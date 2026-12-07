"use client";
import { useState } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";
import type { Question, QuestionType } from "@/lib/types";
import RichTextEditor from "./RichTextEditor";
import { QUESTION_TYPES, TRUE_FALSE_CHOICES, newId, questionProblem, withType } from "./utils";

const INSTRUCTIONS: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: "Enter your question and multiple answers, then select the one correct answer.",
  TRUE_FALSE: "Enter your question text, then select if True or False is the correct answer.",
  FILL_IN_BLANK: "Enter your question text, then define all possible correct answers for the blank. Students will see the question followed by a small text box to type their answer. Answers are not case sensitive.",
};

export default function QuestionEditor({ question, number, onSave, onCancel }: {
  question: Question; number: number; onSave: (question: Question) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Question>(question);
  const [problem, setProblem] = useState("");
  const id = `wd-question-editor-${question._id}`;
  const setChoice = (choiceId: string, changes: Partial<Question["choices"][number]>) =>
    setDraft({ ...draft, choices: draft.choices.map((c) => c._id === choiceId ? { ...c, ...changes } : c) });
  return (
    <form id={id} aria-label={`Edit question ${number}`} className="wd-question-editor mb-6 border border-neutral-400 bg-white"
      onSubmit={(e) => {
        e.preventDefault();
        const cleaned = { ...draft, title: draft.title.trim(), answers: draft.answers.map((a) => a.trim()).filter(Boolean) };
        const message = questionProblem(draft.type === "FILL_IN_BLANK" ? cleaned : draft);
        if (message) { setProblem(message); return; }
        onSave(cleaned);
      }}>
      <div className="flex flex-wrap items-end gap-3 border-b border-neutral-300 bg-neutral-100 p-3">
        <label className="flex-1">
          <span className="block text-sm">Question {number} title</span>
          <input className="w-full" value={draft.title} maxLength={200} placeholder="Question title"
            onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </label>
        <label>
          <span className="block text-sm">Question type</span>
          <select value={draft.type} onChange={(e) => setDraft(withType(draft, e.target.value as QuestionType))}>
            {QUESTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label>
          <span className="block text-sm">pts</span>
          <input type="number" className="w-24" min={0} max={1000} step="any" required value={Number.isFinite(draft.points) ? draft.points : ""}
            onChange={(e) => setDraft({ ...draft, points: e.target.value === "" ? NaN : Number(e.target.value) })} />
        </label>
      </div>
      <div className="p-4">
        <p className="mt-0 text-sm text-neutral-700">{INSTRUCTIONS[draft.type]}</p>
        <h4 className="mb-2 font-semibold">Question:</h4>
        <RichTextEditor id={`${id}-text`} label={`Question ${number} text`} value={draft.question}
          onChange={(html) => setDraft((d) => ({ ...d, question: html }))} />
        <h4 className="mb-2 mt-4 font-semibold">Answers:</h4>
        {draft.type === "MULTIPLE_CHOICE" && (
          <div role="radiogroup" aria-label="Correct answer">
            {draft.choices.map((choice, i) => (
              <div key={choice._id} className={`mb-2 flex items-center gap-2 border-l-4 p-2 ${choice.correct ? "border-green-600 bg-green-50" : "border-transparent"}`}>
                <input type="radio" name={`${id}-correct`} id={`${id}-correct-${choice._id}`} checked={!!choice.correct}
                  onChange={() => setDraft({ ...draft, choices: draft.choices.map((c) => ({ ...c, correct: c._id === choice._id })) })} />
                <label htmlFor={`${id}-correct-${choice._id}`} className={`w-36 shrink-0 text-sm ${choice.correct ? "font-semibold text-green-800" : ""}`}>
                  {choice.correct ? "Correct Answer" : "Possible Answer"}
                </label>
                <input aria-label={`Choice ${i + 1}`} className="min-w-0 flex-1" value={choice.text} maxLength={1000}
                  onChange={(e) => setChoice(choice._id, { text: e.target.value })} />
                <button type="button" aria-label={`Remove choice ${i + 1}`} disabled={draft.choices.length <= 2}
                  className="wd-icon-button p-2 text-red-700 disabled:opacity-30"
                  onClick={() => {
                    const choices = draft.choices.filter((c) => c._id !== choice._id);
                    if (choice.correct && choices.length) choices[0] = { ...choices[0], correct: true };
                    setDraft({ ...draft, choices });
                  }}><FaTrash aria-hidden /></button>
              </div>
            ))}
            <button type="button" className="wd-icon-button mt-1 text-red-700" disabled={draft.choices.length >= 20}
              onClick={() => setDraft({ ...draft, choices: [...draft.choices, { _id: newId(), text: "", correct: false }] })}>
              <FaPlus className="inline" aria-hidden /> Add Another Answer
            </button>
          </div>
        )}
        {draft.type === "TRUE_FALSE" && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="sr-only">Correct answer</legend>
            {[true, false].map((value) => {
              const checked = !!draft.choices.find((c) => c._id === "true")?.correct === value;
              return (
                <label key={String(value)} className={`mb-2 flex items-center gap-2 border-l-4 p-2 ${checked ? "border-green-600 bg-green-50 font-semibold text-green-800" : "border-transparent"}`}>
                  <input type="radio" name={`${id}-true-false`} checked={checked}
                    onChange={() => setDraft({ ...draft, choices: TRUE_FALSE_CHOICES(value) })} />
                  {value ? "True" : "False"}
                </label>
              );
            })}
          </fieldset>
        )}
        {draft.type === "FILL_IN_BLANK" && (
          <div>
            {draft.answers.map((answer, i) => (
              <div key={i} className="mb-2 flex items-center gap-2">
                <label htmlFor={`${id}-answer-${i}`} className="w-36 shrink-0 text-sm">Possible Answer</label>
                <input id={`${id}-answer-${i}`} className="min-w-0 flex-1" value={answer} maxLength={500}
                  onChange={(e) => setDraft({ ...draft, answers: draft.answers.map((a, j) => j === i ? e.target.value : a) })} />
                <button type="button" aria-label={`Remove answer ${i + 1}`} disabled={draft.answers.length <= 1}
                  className="wd-icon-button p-2 text-red-700 disabled:opacity-30"
                  onClick={() => setDraft({ ...draft, answers: draft.answers.filter((_, j) => j !== i) })}><FaTrash aria-hidden /></button>
              </div>
            ))}
            <button type="button" className="wd-icon-button mt-1 text-red-700" disabled={draft.answers.length >= 20}
              onClick={() => setDraft({ ...draft, answers: [...draft.answers, ""] })}>
              <FaPlus className="inline" aria-hidden /> Add Another Answer
            </button>
          </div>
        )}
        {problem && <p role="alert" className="text-red-700">{problem}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" className="wd-button" onClick={onCancel}>Cancel</button>
          <button type="submit" className="wd-button wd-button-primary">Update Question</button>
        </div>
      </div>
    </form>
  );
}
