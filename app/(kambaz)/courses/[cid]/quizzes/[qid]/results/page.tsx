"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { errorMessage } from "@/lib/http";
import type { AttemptResult, Quiz } from "@/lib/types";
import * as client from "../../client";
import QuizReview from "../../QuizReview";
import { availability, formatDate, plural } from "../../utils";
import { useAccount } from "../../../../../account/AccountContext";

export default function QuizResults({ params }: { params: Promise<{ cid: string; qid: string }> }) {
  const { cid, qid } = use(params);
  const { currentUser } = useAccount();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    Promise.all([client.findQuiz(qid), client.findLatestAttempt(qid)])
      .then(([quiz, result]) => { if (active) { setQuiz(quiz); setResult(result); } })
      .catch((e) => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, [qid, currentUser]);
  if (error) return <p role="alert">{error} <Link className="text-blue-700" href={`/courses/${cid}/quizzes/${qid}`}>Back to the quiz</Link></p>;
  if (!quiz || !result) return <p role="status">Loading results…</p>;
  const mine = quiz.attempts;
  const canRetake = !!mine && mine.used < mine.allowed && availability(quiz).open;
  const minutes = result.submittedAt ? Math.max(1, Math.round((Date.parse(result.submittedAt) - Date.parse(result.startedAt)) / 60000)) : 0;
  return (
    <div id="wd-quiz-results" className="max-w-3xl">
      <h2>{quiz.title}</h2>
      <QuizReview result={result} label="Score for your last attempt"
        details={<>Attempt {result.number}{mine ? ` of ${mine.allowed}` : ""} · Submitted {formatDate(result.submittedAt)} · This attempt took {plural(minutes, "minute")}</>} />
      <div className="flex flex-wrap gap-2">
        {canRetake && <Link href={`/courses/${cid}/quizzes/${qid}`} className="wd-button wd-button-primary">Take the Quiz Again</Link>}
        <Link href={`/courses/${cid}/quizzes`} className="wd-button">Back to Quizzes</Link>
      </div>
    </div>
  );
}
