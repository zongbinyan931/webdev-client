"use client";
import { FaCheck, FaTimes } from "react-icons/fa";
import type { Question, QuizResponse } from "@/lib/types";
import { RichText } from "./RichTextEditor";
import { plural } from "./utils";

/**
 * One question as a quiz taker sees it. With `onAnswer` the inputs are live; with `response` the
 * question is shown read-only with the grading result, and correct answers when `reveal` is set.
 */
export default function QuestionView({ question, index, answer, onAnswer, response, reveal = false }: {
  question: Question; index: number; answer: string; onAnswer?: (answer: string) => void;
  response?: QuizResponse; reveal?: boolean;
}) {
  const name = `wd-question-${question._id}`;
  const readOnly = !onAnswer;
  return (
    <section aria-labelledby={`${name}-heading`}
      className={`wd-quiz-question mb-6 border bg-white ${response ? (response.correct ? "border-green-600" : "border-red-600") : "border-neutral-300"}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 bg-neutral-100 px-4 py-2">
        <h3 id={`${name}-heading`} className="m-0 text-base font-semibold">
          Question {index + 1}{question.title ? `: ${question.title}` : ""}
        </h3>
        <span className="text-sm text-neutral-700">
          {response ? `${response.points} / ${plural(question.points, "pt")}` : plural(question.points, "pt")}
        </span>
      </header>
      <div className="p-4">
        {response && (
          <p className={`mt-0 flex items-center gap-2 font-semibold ${response.correct ? "text-green-700" : "text-red-700"}`}>
            {response.correct ? <FaCheck aria-hidden /> : <FaTimes aria-hidden />}
            {response.correct ? "Correct" : response.answer ? "Incorrect" : "Not answered"}
          </p>
        )}
        <RichText html={question.question} className="mb-4" />
        {question.type === "FILL_IN_BLANK" ? (
          <div>
            <label className="block text-sm text-neutral-700" htmlFor={`${name}-input`}>Your answer</label>
            <input id={`${name}-input`} className="w-full max-w-md rounded border border-neutral-400 p-2" value={answer}
              readOnly={readOnly} maxLength={500} autoComplete="off"
              onChange={(e) => onAnswer?.(e.target.value)} />
            {reveal && question.answers.length > 0 && (
              <p className="mb-0 mt-2 text-sm text-green-800">Correct answers: {question.answers.join(", ")}</p>
            )}
          </div>
        ) : (
          <fieldset className="m-0 border-0 p-0">
            <legend className="sr-only">Answers for question {index + 1}</legend>
            {question.choices.map((choice) => {
              const selected = answer === choice._id;
              const correct = reveal && choice.correct;
              return (
                <label key={choice._id}
                  className={`flex items-center gap-3 border-t border-neutral-200 px-2 py-2 ${correct ? "bg-green-50" : selected && response && !response.correct ? "bg-red-50" : ""}`}>
                  <input type="radio" name={name} value={choice._id} checked={selected} disabled={readOnly}
                    onChange={() => onAnswer?.(choice._id)} />
                  <span className="flex-1">{choice.text}</span>
                  {correct && <span className="text-sm font-semibold text-green-800">Correct answer</span>}
                  {response && selected && <span className="text-sm text-neutral-600">Your answer</span>}
                </label>
              );
            })}
          </fieldset>
        )}
      </div>
    </section>
  );
}
