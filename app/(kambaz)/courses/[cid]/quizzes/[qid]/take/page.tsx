"use client";
import { use } from "react";
import QuizTaker from "../../QuizTaker";
export default function TakeQuiz({ params }: { params: Promise<{ cid: string; qid: string }> }) {
  const { cid, qid } = use(params);
  return <QuizTaker cid={cid} qid={qid} />;
}
