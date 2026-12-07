"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { FaCircle, FaExclamationCircle, FaRegCircle } from "react-icons/fa";
import { errorMessage } from "@/lib/http";
import type { GradedQuiz, Question, Quiz } from "@/lib/types";
import * as client from "./client";
import QuestionView from "./QuestionView";
import QuizReview from "./QuizReview";
import { RichText } from "./RichTextEditor";
import { formatDate, shuffled } from "./utils";

type Session = { attemptId: string; number: number; startedAt: string; deadline: string | null; questions: Question[] };
/** Locked quizzes remember the furthest question reached, so a reload or resume cannot reopen earlier questions. */
const positionKey = (attemptId: string) => `kambaz-quiz-position:${attemptId}`;

function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Answers a quiz. Students resume the attempt started from the details screen; their answers are saved as
 * they go and the server grades the submission. A faculty preview is graded by the server but never stored.
 */
export default function QuizTaker({ cid, qid, preview = false }: { cid: string; qid: string; preview?: boolean }) {
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [notStarted, setNotStarted] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [result, setResult] = useState<GradedQuiz | null>(null);
  const [round, setRound] = useState(0);
  const [stopped, setStopped] = useState(false);
  const answersRef = useRef(answers);
  const pending = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const submitted = useRef(false);
  const retryAt = useRef(0);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const resultsPath = `/courses/${cid}/quizzes/${qid}/results`;
  const editPath = `/courses/${cid}/quizzes/${qid}/edit?tab=questions`;

  useEffect(() => {
    let active = true;
    (async () => {
      const quiz = await client.findQuiz(qid);
      if (!active) return;
      submitted.current = false;
      setQuiz(quiz); setResult(null); setRemaining(null); setIndex(0); setError("");
      if (preview) {
        const startedAt = new Date();
        const questions = (quiz.questions ?? []).map((q) => (q.type === "MULTIPLE_CHOICE" && quiz.shuffleAnswers ? { ...q, choices: shuffled(q.choices) } : q));
        const deadline = quiz.timeLimit > 0 ? new Date(startedAt.getTime() + quiz.timeLimit * 60_000).toISOString() : null;
        setSession({ attemptId: "", number: 0, startedAt: startedAt.toISOString(), deadline, questions });
        setAnswers({}); answersRef.current = {};
        return;
      }
      if (!quiz.attempts?.inProgress) { setNotStarted(true); return; }
      const attempt = await client.startAttempt(qid);
      if (!active) return;
      const offset = Date.parse(attempt.serverTime) - Date.now();
      setSession({
        attemptId: attempt._id, number: attempt.number, startedAt: attempt.startedAt, questions: attempt.questions,
        deadline: attempt.deadline ? new Date(Date.parse(attempt.deadline) - offset).toISOString() : null,
      });
      setAnswers(attempt.answers); answersRef.current = attempt.answers;
      if (quiz.oneQuestionAtATime && quiz.lockQuestionsAfterAnswering && attempt.questions.length > 1)
        setIndex(Math.min(Number(localStorage.getItem(positionKey(attempt._id))) || 0, attempt.questions.length - 1));
    })().catch((e) => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, [qid, preview, round]);

  const handleClosed = useCallback((e: unknown) => {
    if (axios.isAxiosError(e) && e.response?.status === 409) { submitted.current = true; router.push(resultsPath); return true; }
    return false;
  }, [router, resultsPath]);

  const flush = useCallback(async () => {
    if (preview || !session || !pending.current || submitted.current) return;
    pending.current = false;
    setSaveStatus("Saving…");
    try {
      const { savedAt } = await client.saveAnswers(session.attemptId, answersRef.current);
      setSaveStatus(`Saved at ${new Date(savedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}`);
    } catch (e) {
      if (handleClosed(e)) return;
      pending.current = true;
      setSaveStatus(`Not saved: ${errorMessage(e)}. Retrying…`);
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => void flushRef.current(), 5000);
    }
  }, [preview, session, handleClosed]);
  useEffect(() => { flushRef.current = flush; }, [flush]);

  const submit = useCallback(async (auto = false) => {
    if (!session || submitted.current || (auto && Date.now() < retryAt.current)) return;
    if (!auto) {
      const unanswered = session.questions.filter((q) => !answersRef.current[q._id]?.trim()).length;
      if (unanswered && !confirm(`You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit anyway?`)) return;
    }
    submitted.current = true;
    clearTimeout(saveTimer.current);
    setSubmitting(true); setError("");
    try {
      if (preview) {
        setResult(await client.previewQuiz(qid, answersRef.current));
        setSubmitting(false);
        window.scrollTo({ top: 0 });
      } else {
        await client.submitAttempt(session.attemptId, answersRef.current);
        localStorage.removeItem(positionKey(session.attemptId));
        router.push(resultsPath);
      }
    } catch (e) {
      setSubmitting(false); setError(errorMessage(e));
      const status = axios.isAxiosError(e) ? e.response?.status ?? 0 : 0;
      // Automatic submission stops on client errors (for example a deleted quiz) and retries network or server errors.
      if (auto && status >= 400 && status < 500) { setStopped(true); return; }
      submitted.current = false;
      if (auto) retryAt.current = Date.now() + 5000;
    }
  }, [session, preview, qid, router, resultsPath]);

  useEffect(() => {
    if (!session?.deadline || result) return;
    const deadline = Date.parse(session.deadline);
    const tick = () => {
      const left = deadline - Date.now();
      setRemaining(left);
      if (left <= 0) void submit(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session, result, submit]);

  useEffect(() => () => {
    clearTimeout(saveTimer.current);
    if (pending.current && !submitted.current) void flushRef.current();
  }, []);

  function answer(questionId: string, value: string) {
    const next = { ...answersRef.current, [questionId]: value };
    answersRef.current = next;
    setAnswers(next);
    if (preview) return;
    pending.current = true;
    setSaveStatus("Unsaved changes");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void flush(), 800);
  }
  function goTo(next: number, lockedMode: boolean) {
    void flush();
    setIndex(next);
    if (lockedMode && !preview && session) localStorage.setItem(positionKey(session.attemptId), String(next));
  }

  if (error && !session) return <p role="alert">{error} <Link className="text-blue-700" href={`/courses/${cid}/quizzes/${qid}`}>Back to the quiz</Link></p>;
  if (notStarted) return <p>You do not have an attempt in progress. <Link className="text-blue-700" href={`/courses/${cid}/quizzes/${qid}`}>Open the quiz</Link> to start one.</p>;
  if (!quiz || !session) return <p role="status">Loading quiz…</p>;
  const editQuiz = <Link id="wd-preview-edit-quiz" href={editPath} className="wd-button">Edit Quiz</Link>;
  if (result) {
    return (
      <div id="wd-quiz-preview-results" className="max-w-3xl">
        <p className="flex items-center gap-2 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <FaExclamationCircle aria-hidden /> Preview results. These answers were graded but not saved.
        </p>
        <h2>{quiz.title}</h2>
        <QuizReview result={result} label="Preview score" />
        <div className="flex flex-wrap gap-2">
          {editQuiz}
          <button className="wd-button" onClick={() => setRound((r) => r + 1)}>Preview Again</button>
          <Link href={`/courses/${cid}/quizzes`} className="wd-button">Back to Quizzes</Link>
        </div>
      </div>
    );
  }
  const questions = session.questions;
  const single = quiz.oneQuestionAtATime && questions.length > 1;
  const locked = single && quiz.lockQuestionsAfterAnswering;
  const shown = single ? [questions[index]] : questions;
  const answered = (id: string) => !!answers[id]?.trim();
  return (
    <div id="wd-quiz-taker" className="flex flex-col gap-6 lg:flex-row">
      <div className="min-w-0 max-w-3xl flex-1">
        {preview && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-red-300 bg-red-50 p-3 text-red-800">
            <span className="flex items-center gap-2"><FaExclamationCircle aria-hidden /> This is a preview of the quiz. Answers are graded but not saved.</span>
            {editQuiz}
          </div>
        )}
        <h2>{quiz.title}</h2>
        <p className="text-sm text-neutral-600">Started: {formatDate(session.startedAt)}{preview ? "" : ` · Attempt ${session.number}`}</p>
        {quiz.webcamRequired && <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">This quiz requires a webcam.</p>}
        {quiz.description && <><h3 className="text-lg font-semibold">Quiz Instructions</h3><RichText html={quiz.description} className="mb-4" /></>}
        <hr />
        {questions.length === 0 && <p>This quiz has no questions yet.</p>}
        {shown.map((question) => (
          <QuestionView key={question._id} question={question} index={questions.indexOf(question)} answer={answers[question._id] ?? ""}
            onAnswer={(value) => answer(question._id, value)} />
        ))}
        {single && (
          <div className="mb-4 flex justify-between">
            {!locked && index > 0 ? <button className="wd-button" onClick={() => setIndex(index - 1)}>◀ Previous</button> : <span />}
            {index < questions.length - 1 && <button className="wd-button" onClick={() => goTo(index + 1, locked)}>Next ▶</button>}
          </div>
        )}
        {error && <p role="alert" className="text-red-700">{error}{stopped && <> <Link className="text-blue-700" href={`/courses/${cid}/quizzes/${qid}`}>Back to the quiz</Link></>}</p>}
        {questions.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-3 border border-neutral-300 p-3">
            <span className="text-sm text-neutral-600" role="status">{saveStatus}</span>
            <button id="wd-submit-quiz" disabled={submitting} className="rounded border-0 bg-red-600 px-4 py-2 text-white disabled:opacity-60"
              onClick={() => void submit()}>{submitting ? "Submitting…" : "Submit Quiz"}</button>
          </div>
        )}
      </div>
      <aside className="w-full shrink-0 lg:w-56">
        {remaining !== null && (
          <p role="timer" aria-live="off" className={`mt-0 rounded border p-2 text-center ${remaining < 60_000 ? "border-red-400 text-red-700" : "border-neutral-300"}`}>
            Time remaining<br /><strong className="text-xl">{clock(remaining)}</strong>
          </p>
        )}
        <h3 className="text-base font-semibold">Questions</h3>
        <ul className="m-0 list-none p-0">
          {questions.map((q, i) => (
            <li key={q._id}>
              <button disabled={!single || (locked && i !== index)} aria-current={single && i === index ? "step" : undefined}
                className={`wd-icon-button flex w-full items-center gap-2 border-l-[3px] px-2 py-1 text-left ${single && i === index ? "border-l-black font-semibold" : "border-l-transparent"} ${single && !(locked && i !== index) ? "text-red-700" : ""}`}
                onClick={() => goTo(i, locked)}>
                {answered(q._id) ? <FaCircle className="text-xs" aria-label="Answered" /> : <FaRegCircle className="text-xs" aria-label="Not answered" />}
                Question {i + 1}
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
