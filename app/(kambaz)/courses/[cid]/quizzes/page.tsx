"use client";
import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaBan, FaCheckCircle, FaEllipsisV, FaPlus, FaRocket } from "react-icons/fa";
import { errorMessage } from "@/lib/http";
import type { Quiz } from "@/lib/types";
import { useAccount } from "../../../account/AccountContext";
import { useQuizzesStore } from "../../../store/quizzesStore";
import { availability, formatDate, isFaculty, plural } from "./utils";

const SORTS = {
  name: (a: Quiz, b: Quiz) => a.title.localeCompare(b.title, undefined, { numeric: true }),
  due: (a: Quiz, b: Quiz) => (a.dueDate || "￿").localeCompare(b.dueDate || "￿"),
  available: (a: Quiz, b: Quiz) => (a.availableDate || "").localeCompare(b.availableDate || ""),
};
const SORT_LABELS: [keyof typeof SORTS, string][] = [["name", "Sort by name"], ["due", "Sort by due date"], ["available", "Sort by available date"]];

export default function Quizzes({ params }: { params: Promise<{ cid: string }> }) {
  const { cid } = use(params);
  const { currentUser } = useAccount();
  const faculty = isFaculty(currentUser);
  const { quizzes, loadQuizzes, createQuiz, setPublished, deleteQuiz } = useQuizzesStore();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("due");
  const [menu, setMenu] = useState("");
  const [busy, setBusy] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    loadQuizzes(cid).catch((e) => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [cid, currentUser, loadQuizzes]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu("");
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [menu]);
  const visible = useMemo(() => quizzes
    .filter((q) => q.course === cid && q.title.toLowerCase().includes(search.trim().toLowerCase()))
    .sort(SORTS[sort]), [quizzes, cid, search, sort]);
  async function run(id: string, action: () => Promise<void>) {
    setBusy(id); setError(""); setMenu("");
    try { await action(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(""); }
  }
  if (!currentUser) return <p>Please <Link className="text-blue-700" href="/account/signin">sign in</Link> to see quizzes.</p>;
  return (
    <div id="wd-quizzes">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input id="wd-search-quiz" aria-label="Search for quiz" placeholder="Search for Quiz" className="rounded border border-neutral-300 p-2"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        {faculty && (
          <button id="wd-add-quiz" disabled={busy === "new"} className="rounded border-0 bg-red-600 px-3 py-2 text-white disabled:opacity-60"
            onClick={() => void run("new", async () => {
              const quiz = await createQuiz(cid);
              router.push(`/courses/${cid}/quizzes/${quiz._id}/edit`);
            })}>
            <FaPlus className="inline" aria-hidden /> Quiz
          </button>
        )}
      </div>
      {error && <p role="alert" className="rounded bg-red-100 p-3 text-red-800">{error}</p>}
      {loading && <p role="status">Loading quizzes…</p>}
      <h3 className="m-0 border border-neutral-300 bg-neutral-200 p-3 text-base font-semibold">Assignment Quizzes</h3>
      <ul id="wd-quiz-list" className="m-0 list-none p-0">
        {!loading && visible.map((quiz) => {
          const status = availability(quiz);
          const mine = quiz.attempts;
          return (
            <li key={quiz._id} className="wd-quiz-list-item flex items-start gap-3 border border-t-0 border-neutral-300 border-l-[3px] border-l-green-600 bg-white p-3">
              <FaRocket className={`mt-1 shrink-0 text-xl ${quiz.published ? "text-green-700" : "text-neutral-400"}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <Link href={`/courses/${cid}/quizzes/${quiz._id}`} className="font-semibold text-neutral-900 no-underline">{quiz.title}</Link>
                <div className="mt-1 text-sm text-neutral-600">
                  <strong className={status.open ? "text-green-800" : ""}>{status.label}</strong>
                  {quiz.dueDate && <> | <strong>Due</strong> {formatDate(quiz.dueDate)}</>}
                  {" "}| {plural(quiz.points, "pt")} | {plural(quiz.questionCount ?? 0, "Question")}
                  {!faculty && mine && mine.lastScore !== null && <> | <strong>Score</strong> {mine.lastScore}/{mine.lastPoints}</>}
                  {!faculty && mine?.inProgress && <> | <strong>In progress</strong></>}
                </div>
              </div>
              {faculty && (
                <div className="flex items-center gap-2">
                  <button aria-label={quiz.published ? `Unpublish ${quiz.title}` : `Publish ${quiz.title}`} title={quiz.published ? "Published — click to unpublish" : "Not published — click to publish"}
                    disabled={busy === quiz._id} className="wd-icon-button p-1 text-xl"
                    onClick={() => void run(quiz._id, () => setPublished(quiz, !quiz.published))}>
                    {quiz.published ? <FaCheckCircle className="text-green-600" /> : <FaBan className="text-neutral-500" />}
                  </button>
                  <div className="relative" ref={menu === quiz._id ? menuRef : undefined}>
                    <button aria-label={`Actions for ${quiz.title}`} aria-haspopup="menu" aria-expanded={menu === quiz._id}
                      className="wd-icon-button p-1" onClick={() => setMenu(menu === quiz._id ? "" : quiz._id)}><FaEllipsisV /></button>
                    {menu === quiz._id && (
                      <ul role="menu" className="absolute right-0 z-10 m-0 w-56 list-none rounded border border-neutral-300 bg-white p-1 shadow">
                        <li role="none"><button role="menuitem" className="wd-icon-button block w-full px-3 py-2 text-left hover:bg-neutral-100"
                          onClick={() => router.push(`/courses/${cid}/quizzes/${quiz._id}`)}>Edit</button></li>
                        <li role="none"><button role="menuitem" className="wd-icon-button block w-full px-3 py-2 text-left hover:bg-neutral-100"
                          onClick={() => void run(quiz._id, () => setPublished(quiz, !quiz.published))}>{quiz.published ? "Unpublish" : "Publish"}</button></li>
                        <li role="none"><button role="menuitem" className="wd-icon-button block w-full px-3 py-2 text-left text-red-700 hover:bg-neutral-100"
                          onClick={() => { if (confirm(`Delete ${quiz.title}? Its questions and all attempts will be removed.`)) void run(quiz._id, () => deleteQuiz(quiz._id)); else setMenu(""); }}>Delete</button></li>
                        <li role="separator" className="my-1 border-t border-neutral-200" />
                        {SORT_LABELS.map(([key, text]) => (
                          <li key={key} role="none"><button role="menuitemradio" aria-checked={sort === key}
                            className={`wd-icon-button block w-full px-3 py-2 text-left hover:bg-neutral-100 ${sort === key ? "font-semibold" : ""}`}
                            onClick={() => { setSort(key); setMenu(""); }}>{text}</button></li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!loading && !error && visible.length === 0 && (
        <p className="border border-t-0 border-neutral-300 p-3 text-neutral-600">
          {search ? "No quizzes match your search." : faculty ? "No quizzes yet. Click + Quiz to add one." : "No quizzes are available yet."}
        </p>
      )}
    </div>
  );
}
