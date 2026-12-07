import type { Question, QuestionType, Quiz } from "@/lib/types";

export const QUIZ_TYPES = [
  { value: "GRADED_QUIZ", label: "Graded Quiz" }, { value: "PRACTICE_QUIZ", label: "Practice Quiz" },
  { value: "GRADED_SURVEY", label: "Graded Survey" }, { value: "UNGRADED_SURVEY", label: "Ungraded Survey" },
];
export const ASSIGNMENT_GROUPS = [
  { value: "QUIZZES", label: "Quizzes" }, { value: "EXAMS", label: "Exams" },
  { value: "ASSIGNMENTS", label: "Assignments" }, { value: "PROJECT", label: "Project" },
];
export const SHOW_CORRECT_ANSWERS = [
  { value: "IMMEDIATELY", label: "Immediately after submission" },
  { value: "AFTER_DUE_DATE", label: "After the due date" }, { value: "NEVER", label: "Never" },
];
export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "MULTIPLE_CHOICE", label: "Multiple Choice" }, { value: "TRUE_FALSE", label: "True/False" },
  { value: "FILL_IN_BLANK", label: "Fill in the Blank" },
];
export const label = (options: { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? value;
export const isFaculty = (user?: { role: string } | null) => !!user && ["FACULTY", "ADMIN"].includes(user.role);
export const yesNo = (value: boolean) => (value ? "Yes" : "No");
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}
export function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const TRUE_FALSE_CHOICES = (isTrue = true) => [
  { _id: "true", text: "True", correct: isTrue }, { _id: "false", text: "False", correct: !isTrue },
];
export function withType(question: Question, type: QuestionType): Question {
  if (type === "TRUE_FALSE") return { ...question, type, answers: [], choices: TRUE_FALSE_CHOICES() };
  if (type === "FILL_IN_BLANK") return { ...question, type, choices: [], answers: question.answers.length ? question.answers : [""] };
  const choices = question.type === "MULTIPLE_CHOICE" && question.choices.length ? question.choices
    : [{ _id: newId(), text: "", correct: true }, { _id: newId(), text: "", correct: false }];
  return { ...question, type, answers: [], choices };
}
export const newQuestion = (): Question =>
  withType({ _id: newId(), type: "MULTIPLE_CHOICE", title: "", points: 1, question: "", choices: [], answers: [] }, "MULTIPLE_CHOICE");
/** Mirrors the server's question validation so problems are shown before saving. */
export function questionProblem(q: Question) {
  if (!Number.isFinite(q.points) || q.points < 0) return "Points cannot be negative.";
  if (q.type === "MULTIPLE_CHOICE") {
    if (q.choices.length < 2) return "Add at least two choices.";
    if (q.choices.some((c) => !c.text.trim())) return "Every choice needs text.";
    if (q.choices.filter((c) => c.correct).length !== 1) return "Select exactly one correct choice.";
  }
  if (q.type === "FILL_IN_BLANK" && !q.answers.some((a) => a.trim())) return "Add at least one correct answer.";
  return "";
}
export const totalPoints = (questions: Question[] = []) => questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

export function formatDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })} at ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}
/** ISO timestamp → value for a datetime-local input in the browser's time zone. */
export function toLocalInput(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : "");
export function availability(quiz: Pick<Quiz, "availableDate" | "untilDate">, now = Date.now()) {
  if (quiz.untilDate && now > Date.parse(quiz.untilDate)) return { open: false, label: "Closed" };
  if (quiz.availableDate && now < Date.parse(quiz.availableDate)) return { open: false, label: `Not available until ${formatDate(quiz.availableDate)}` };
  return { open: true, label: "Available" };
}
