"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaPencilAlt } from "react-icons/fa";
import { errorMessage } from "@/lib/http";
import type { Quiz } from "@/lib/types";
import { useAccount } from "../../../../account/AccountContext";
import * as client from "../client";
import { RichText } from "../RichTextEditor";
import { ASSIGNMENT_GROUPS, QUIZ_TYPES, SHOW_CORRECT_ANSWERS, availability, formatDate, isFaculty, label, plural, yesNo } from "../utils";

export default function QuizDetails({ params }: { params: Promise<{ cid: string; qid: string }> }) {
  const { cid, qid } = use(params);
  const { currentUser } = useAccount();
  const faculty = isFaculty(currentUser);
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [error, setError] = useState("");
  const [startError, setStartError] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    client.findQuiz(qid).then((quiz) => { if (active) setQuiz(quiz); })
      .catch((e) => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, [qid, currentUser]);
  if (!currentUser) return <p>Please <Link className="text-blue-700" href="/account/signin">sign in</Link> to see this quiz.</p>;
  if (error) return <p role="alert">{error} <Link className="text-blue-700" href={`/courses/${cid}/quizzes`}>Back to quizzes</Link></p>;
  if (!quiz) return <p role="status">Loading quiz…</p>;
  const status = availability(quiz);
  const mine = quiz.attempts;
  const canStart = !!mine && (mine.inProgress || (status.open && mine.used < mine.allowed));
  async function start() {
    setStarting(true); setStartError("");
    try {
      await client.startAttempt(qid, accessCode || undefined);
      router.push(`/courses/${cid}/quizzes/${qid}/take`);
    } catch (e) { setStartError(errorMessage(e)); setStarting(false); }
  }
  const rows: [string, string][] = [
    ["Quiz Type", label(QUIZ_TYPES, quiz.quizType)], ["Points", String(quiz.points)],
    ["Assignment Group", label(ASSIGNMENT_GROUPS, quiz.assignmentGroup)], ["Shuffle Answers", yesNo(quiz.shuffleAnswers)],
    ["Time Limit", quiz.timeLimit ? plural(quiz.timeLimit, "Minute") : "No time limit"], ["Multiple Attempts", yesNo(quiz.multipleAttempts)],
    ...(quiz.multipleAttempts ? [["How Many Attempts", String(quiz.howManyAttempts)] as [string, string]] : []),
    ["Show Correct Answers", label(SHOW_CORRECT_ANSWERS, quiz.showCorrectAnswers)],
    ["Access Code", faculty ? quiz.accessCode || "None" : quiz.requiresAccessCode ? "Required" : "None"],
    ["One Question at a Time", yesNo(quiz.oneQuestionAtATime)], ["Webcam Required", yesNo(quiz.webcamRequired)],
    ["Lock Questions After Answering", yesNo(quiz.lockQuestionsAfterAnswering)],
  ];
  return (
    <div id="wd-quiz-details" className="max-w-4xl">
      {faculty && (
        <div className="mb-3 flex justify-center gap-2">
          <Link id="wd-quiz-preview" href={`/courses/${cid}/quizzes/${qid}/preview`} className="wd-button">Preview</Link>
          <Link id="wd-quiz-edit" href={`/courses/${cid}/quizzes/${qid}/edit`} className="wd-button"><FaPencilAlt className="inline" aria-hidden /> Edit</Link>
        </div>
      )}
      <hr />
      <h2 className="flex flex-wrap items-center gap-3">
        {quiz.title}
        {faculty && <span className={`rounded px-2 py-0.5 text-sm ${quiz.published ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-700"}`}>
          {quiz.published ? "Published" : "Not published"}</span>}
      </h2>
      {faculty ? (
        <dl className="wd-quiz-properties grid grid-cols-[minmax(0,16rem)_1fr] gap-x-6 gap-y-2">
          {rows.map(([name, value]) => (
            <div key={name} className="contents"><dt className="text-right font-semibold">{name}</dt><dd className="m-0">{value}</dd></div>
          ))}
        </dl>
      ) : (
        <dl className="flex flex-wrap gap-x-8 gap-y-1 border-y border-neutral-300 py-2">
          <div><dt className="inline font-semibold">Due </dt><dd className="inline m-0">{quiz.dueDate ? formatDate(quiz.dueDate) : "No due date"}</dd></div>
          <div><dt className="inline font-semibold">Points </dt><dd className="inline m-0">{quiz.points}</dd></div>
          <div><dt className="inline font-semibold">Questions </dt><dd className="inline m-0">{quiz.questionCount}</dd></div>
          <div><dt className="inline font-semibold">Time Limit </dt><dd className="inline m-0">{quiz.timeLimit ? plural(quiz.timeLimit, "Minute") : "None"}</dd></div>
          <div><dt className="inline font-semibold">Allowed Attempts </dt><dd className="inline m-0">{mine?.allowed ?? 1}</dd></div>
          {quiz.webcamRequired && <div><dt className="inline font-semibold">Webcam </dt><dd className="inline m-0">Required</dd></div>}
        </dl>
      )}
      <table className="my-6 w-full border-collapse text-left">
        <thead><tr className="border-b border-neutral-300">{["Due", "For", "Available from", "Until"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody><tr>
          <td className="p-2">{formatDate(quiz.dueDate) || "—"}</td><td className="p-2">Everyone</td>
          <td className="p-2">{formatDate(quiz.availableDate) || "—"}</td><td className="p-2">{formatDate(quiz.untilDate) || "—"}</td>
        </tr></tbody>
      </table>
      {quiz.description && <><h3 className="text-lg font-semibold">Instructions</h3><RichText html={quiz.description} className="mb-6" /></>}
      {!faculty && mine && (
        <div id="wd-quiz-start" className="border-t border-neutral-300 pt-4">
          {!status.open && !mine.inProgress && <p className="font-semibold">{status.label}</p>}
          {status.open && !mine.inProgress && mine.used >= mine.allowed && <p className="font-semibold">You have used all {plural(mine.allowed, "attempt")} for this quiz.</p>}
          {canStart && (
            <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void start(); }}>
              {quiz.requiresAccessCode && !mine.inProgress && (
                <label>Access code
                  <input className="block rounded border border-neutral-400 p-2" required value={accessCode} autoComplete="off"
                    onChange={(e) => setAccessCode(e.target.value)} />
                </label>
              )}
              <button id="wd-start-quiz" disabled={starting} className="rounded bg-red-600 px-4 py-2 text-white disabled:opacity-60">
                {mine.inProgress ? "Resume Quiz" : mine.used ? "Take the Quiz Again" : "Start the Quiz"}
              </button>
              {mine.used > 0 && <span className="text-sm text-neutral-600">{plural(Math.max(mine.allowed - mine.used, 0), "attempt")} left</span>}
              {startError && <p role="alert" className="w-full text-red-700">{startError}</p>}
            </form>
          )}
          {mine.lastScore !== null && (
            <div id="wd-last-attempt" className="mt-6">
              <h3 className="text-lg font-semibold">Last attempt</h3>
              <p className="m-0">Score: <strong>{mine.lastScore}</strong> out of {mine.lastPoints} · Submitted {formatDate(mine.lastSubmittedAt)}</p>
              <Link className="mt-2 inline-block text-blue-700" href={`/courses/${cid}/quizzes/${qid}/results`}>View your answers</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
