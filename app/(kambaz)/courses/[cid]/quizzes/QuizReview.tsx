"use client";
import type { ReactNode } from "react";
import type { GradedQuiz } from "@/lib/types";
import QuestionView from "./QuestionView";

/** The score and every question with the answer given, marked correct or incorrect. */
export default function QuizReview({ result, label = "Score", details }: { result: GradedQuiz; label?: string; details?: ReactNode }) {
  const responses = new Map(result.responses.map((r) => [r.question, r]));
  return (
    <>
      <div className="mb-6 border border-neutral-300 bg-neutral-50 p-4">
        <p className="m-0 text-xl">{label}: <strong id="wd-quiz-score">{result.score}</strong> out of {result.points}</p>
        {details && <p className="mb-0 text-sm text-neutral-600">{details}</p>}
        {!result.correctAnswersShown && <p className="mb-0 text-sm text-neutral-600">Correct answers are hidden for this quiz.</p>}
      </div>
      {result.questions.map((question, i) => (
        <QuestionView key={question._id} question={question} index={i} answer={responses.get(question._id)?.answer ?? ""}
          response={responses.get(question._id)} reveal={result.correctAnswersShown} />
      ))}
    </>
  );
}
