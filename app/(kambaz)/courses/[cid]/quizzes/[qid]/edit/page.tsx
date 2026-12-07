"use client";
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaArrowDown, FaArrowUp, FaBan, FaCheckCircle, FaPencilAlt, FaPlus, FaTrash } from "react-icons/fa";
import { errorMessage } from "@/lib/http";
import type { Question, Quiz } from "@/lib/types";
import { useAccount } from "../../../../../account/AccountContext";
import * as client from "../../client";
import RichTextEditor from "../../RichTextEditor";
import QuestionEditor from "../../QuestionEditor";
import QuestionView from "../../QuestionView";
import {
  ASSIGNMENT_GROUPS, QUIZ_TYPES, SHOW_CORRECT_ANSWERS, fromLocalInput, isFaculty, newQuestion, toLocalInput, totalPoints,
} from "../../utils";

const editable = (q: Quiz) => ({
  title: q.title, description: q.description, quizType: q.quizType, assignmentGroup: q.assignmentGroup,
  shuffleAnswers: q.shuffleAnswers, timeLimit: q.timeLimit, multipleAttempts: q.multipleAttempts, howManyAttempts: q.howManyAttempts,
  showCorrectAnswers: q.showCorrectAnswers, accessCode: q.accessCode ?? "", oneQuestionAtATime: q.oneQuestionAtATime,
  webcamRequired: q.webcamRequired, lockQuestionsAfterAnswering: q.lockQuestionsAfterAnswering,
  dueDate: q.dueDate, availableDate: q.availableDate, untilDate: q.untilDate, questions: q.questions ?? [],
});
function dateProblem(q: Quiz) {
  const [due, available, until] = [q.dueDate, q.availableDate, q.untilDate].map((d) => (d ? Date.parse(d) : NaN));
  if (available > until) return "The available date must be before the until date.";
  if (available > due) return "The due date must be after the available date.";
  if (due > until) return "The due date must be before the until date.";
  return "";
}

export default function QuizEditor({ params, searchParams }: {
  params: Promise<{ cid: string; qid: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { cid, qid } = use(params);
  const { tab: requestedTab } = use(searchParams);
  const { currentUser } = useAccount();
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [saved, setSaved] = useState("");
  const [tab, setTab] = useState<"details" | "questions">(requestedTab === "questions" ? "questions" : "details");
  const [editing, setEditing] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!isFaculty(currentUser)) return;
    let active = true;
    client.findQuiz(qid).then((q) => { if (active) { setQuiz(q); setSaved(JSON.stringify(editable(q))); } })
      .catch((e) => { if (active) setLoadError(errorMessage(e)); });
    return () => { active = false; };
  }, [qid, currentUser]);
  const dirty = useMemo(() => !!quiz && JSON.stringify(editable(quiz)) !== saved, [quiz, saved]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  if (!isFaculty(currentUser)) return <p role="alert">Only faculty can edit quizzes. <Link className="text-blue-700" href={`/courses/${cid}/quizzes`}>Back to quizzes</Link></p>;
  if (loadError) return <p role="alert">{loadError} <Link className="text-blue-700" href={`/courses/${cid}/quizzes`}>Back to quizzes</Link></p>;
  if (!quiz) return <p role="status">Loading quiz…</p>;
  const questions = quiz.questions ?? [];
  const points = totalPoints(questions);
  const update = (changes: Partial<Quiz>) => setQuiz((q) => (q ? { ...q, ...changes } : q));
  const setQuestions = (change: (questions: Question[]) => Question[]) => setQuiz((q) => (q ? { ...q, questions: change(q.questions ?? []) } : q));
  const stopEditing = (id: string) => { setEditing((ids) => ids.filter((x) => x !== id)); setFresh((ids) => ids.filter((x) => x !== id)); };
  async function save(publish: boolean) {
    if (!quiz) return;
    if (editing.length) { setTab("questions"); setError("Update or cancel the questions you are editing before saving the quiz."); return; }
    if (!quiz.title.trim()) { setTab("details"); setError("Enter a quiz title."); return; }
    const problem = dateProblem(quiz);
    if (problem) { setTab("details"); setError(problem); return; }
    setSaving(true); setError("");
    try {
      const body = { ...editable(quiz), title: quiz.title.trim(), published: publish || quiz.published };
      const result = await client.updateQuiz(qid, body);
      setSaved(JSON.stringify(editable(result)));
      setQuiz(result);
      router.push(publish ? `/courses/${cid}/quizzes` : `/courses/${cid}/quizzes/${result._id}`);
    } catch (e) { setError(errorMessage(e)); setSaving(false); }
  }
  const tabClass = (name: string) => `-mb-px border px-4 py-2 ${tab === name ? "border-neutral-300 border-b-white bg-white font-semibold text-neutral-900" : "border-transparent text-red-700"}`;
  return (
    <div id="wd-quiz-editor" className="max-w-4xl">
      <div className="mb-2 flex flex-wrap items-center justify-end gap-4">
        <span>Points <strong>{points}</strong></span>
        <span className="flex items-center gap-1">
          {quiz.published ? <><FaCheckCircle className="text-green-600" aria-hidden /> Published</> : <><FaBan className="text-neutral-500" aria-hidden /> Not Published</>}
        </span>
        {dirty && <span className="text-sm text-amber-700">Unsaved changes</span>}
      </div>
      <div role="tablist" aria-label="Quiz editor" className="flex border-b border-neutral-300">
        <button role="tab" id="wd-quiz-tab-details" aria-selected={tab === "details"} aria-controls="wd-quiz-panel-details" className={tabClass("details")} onClick={() => setTab("details")}>Details</button>
        <button role="tab" id="wd-quiz-tab-questions" aria-selected={tab === "questions"} aria-controls="wd-quiz-panel-questions" className={tabClass("questions")} onClick={() => setTab("questions")}>
          Questions ({questions.length})
        </button>
      </div>
      <section role="tabpanel" id="wd-quiz-panel-details" aria-labelledby="wd-quiz-tab-details" hidden={tab !== "details"} className="py-4">
        <label htmlFor="wd-quiz-title" className="font-semibold">Quiz Title</label>
        <input id="wd-quiz-title" className="mb-4 w-full" required maxLength={200} value={quiz.title} onChange={(e) => update({ title: e.target.value })} />
        <p className="mb-1 font-semibold">Quiz Instructions</p>
        <RichTextEditor id="wd-quiz-description" label="Quiz instructions" value={quiz.description}
          onChange={(description) => update({ description })} />
        <div className="wd-editor-row">
          <label htmlFor="wd-quiz-type">Quiz Type</label>
          <select id="wd-quiz-type" value={quiz.quizType} onChange={(e) => update({ quizType: e.target.value })}>
            {QUIZ_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="wd-editor-row">
          <span>Points</span>
          <span className="pt-2" aria-live="polite">{points} <span className="text-sm text-neutral-600">(sum of question points)</span></span>
        </div>
        <div className="wd-editor-row">
          <label htmlFor="wd-quiz-group">Assignment Group</label>
          <select id="wd-quiz-group" value={quiz.assignmentGroup} onChange={(e) => update({ assignmentGroup: e.target.value })}>
            {ASSIGNMENT_GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div className="wd-editor-row">
          <span>Options</span>
          <fieldset className="space-y-2">
            <legend className="sr-only">Options</legend>
            <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.shuffleAnswers} onChange={(e) => update({ shuffleAnswers: e.target.checked })} /> Shuffle Answers</label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.timeLimit > 0} onChange={(e) => update({ timeLimit: e.target.checked ? 20 : 0 })} /> Time Limit</label>
              {quiz.timeLimit > 0 && (
                <label className="flex items-center gap-2"><input type="number" aria-label="Time limit in minutes" className="w-24" min={1} max={1440} required
                  value={quiz.timeLimit} onChange={(e) => update({ timeLimit: Math.max(1, Math.round(Number(e.target.value) || 1)) })} /> Minutes</label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.multipleAttempts} onChange={(e) => update({ multipleAttempts: e.target.checked })} /> Allow Multiple Attempts</label>
              {quiz.multipleAttempts && (
                <label className="flex items-center gap-2">How many attempts <input type="number" className="w-20" min={1} max={100} required
                  value={quiz.howManyAttempts} onChange={(e) => update({ howManyAttempts: Math.min(100, Math.max(1, Math.round(Number(e.target.value) || 1))) })} /></label>
              )}
            </div>
            <label className="block">Show Correct Answers
              <select className="mt-1 block" value={quiz.showCorrectAnswers} onChange={(e) => update({ showCorrectAnswers: e.target.value })}>
                {SHOW_CORRECT_ANSWERS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label className="block">Access Code
              <input className="mt-1 block" maxLength={64} autoComplete="off" placeholder="None" value={quiz.accessCode ?? ""} onChange={(e) => update({ accessCode: e.target.value })} />
            </label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.oneQuestionAtATime} onChange={(e) => update({ oneQuestionAtATime: e.target.checked })} /> One Question at a Time</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.webcamRequired} onChange={(e) => update({ webcamRequired: e.target.checked })} /> Webcam Required</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={quiz.lockQuestionsAfterAnswering} onChange={(e) => update({ lockQuestionsAfterAnswering: e.target.checked })} /> Lock Questions After Answering</label>
          </fieldset>
        </div>
        <div className="wd-editor-row">
          <span>Assign</span>
          <fieldset className="space-y-2">
            <legend className="sr-only">Assign</legend>
            <p className="m-0"><strong>Assign to</strong><br />Everyone</p>
            {([["dueDate", "Due"], ["availableDate", "Available from"], ["untilDate", "Until"]] as const).map(([key, text]) => (
              <label key={key} className="block">{text}
                <input type="datetime-local" className="mt-1 block" value={toLocalInput(quiz[key])} onChange={(e) => update({ [key]: fromLocalInput(e.target.value) })} />
              </label>
            ))}
          </fieldset>
        </div>
      </section>
      <section role="tabpanel" id="wd-quiz-panel-questions" aria-labelledby="wd-quiz-tab-questions" hidden={tab !== "questions"} className="py-4">
        <div className="mb-4 flex items-center justify-between">
          <span>Total points: <strong>{points}</strong></span>
          <button id="wd-new-question" className="wd-button" onClick={() => {
            const question = newQuestion();
            setQuestions((qs) => [...qs, question]);
            setEditing((ids) => [...ids, question._id]); setFresh((ids) => [...ids, question._id]);
          }}><FaPlus className="inline" aria-hidden /> New Question</button>
        </div>
        {questions.length === 0 && <p className="text-neutral-600">No questions yet. Click New Question to add one.</p>}
        {questions.map((question, i) => editing.includes(question._id) ? (
          <QuestionEditor key={question._id} question={question} number={i + 1}
            onSave={(q) => { setQuestions((qs) => qs.map((x) => (x._id === q._id ? q : x))); stopEditing(q._id); }}
            onCancel={() => { if (fresh.includes(question._id)) setQuestions((qs) => qs.filter((x) => x._id !== question._id)); stopEditing(question._id); }} />
        ) : (
          <div key={question._id} className="relative">
            <div className="absolute right-2 top-12 z-10 flex gap-1">
              <button aria-label={`Move question ${i + 1} up`} disabled={i === 0} className="rounded border bg-white p-1 disabled:opacity-30"
                onClick={() => setQuestions((qs) => { const r = [...qs]; [r[i - 1], r[i]] = [r[i], r[i - 1]]; return r; })}><FaArrowUp aria-hidden /></button>
              <button aria-label={`Move question ${i + 1} down`} disabled={i === questions.length - 1} className="rounded border bg-white p-1 disabled:opacity-30"
                onClick={() => setQuestions((qs) => { const r = [...qs]; [r[i + 1], r[i]] = [r[i], r[i + 1]]; return r; })}><FaArrowDown aria-hidden /></button>
              <button aria-label={`Edit question ${i + 1}`} className="rounded border bg-white p-1" onClick={() => setEditing((ids) => [...ids, question._id])}><FaPencilAlt aria-hidden /></button>
              <button aria-label={`Delete question ${i + 1}`} className="rounded border bg-white p-1 text-red-700"
                onClick={() => { if (confirm(`Delete question ${i + 1}?`)) setQuestions((qs) => qs.filter((x) => x._id !== question._id)); }}><FaTrash aria-hidden /></button>
            </div>
            <QuestionView question={question} index={i} answer="" reveal />
          </div>
        ))}
      </section>
      {error && <p role="alert" className="rounded bg-red-100 p-3 text-red-800">{error}</p>}
      <hr />
      <div className="flex flex-wrap justify-end gap-2">
        <Link id="wd-quiz-cancel" href={`/courses/${cid}/quizzes`} className="wd-button">Cancel</Link>
        <button id="wd-quiz-save-publish" disabled={saving} className="wd-button" onClick={() => void save(true)}>Save &amp; Publish</button>
        <button id="wd-quiz-save" disabled={saving} className="wd-button wd-button-primary" onClick={() => void save(false)}>Save</button>
      </div>
    </div>
  );
}
