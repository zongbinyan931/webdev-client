"use client";
import { use } from "react";
import Link from "next/link";
import QuizTaker from "../../QuizTaker";
import { useAccount } from "../../../../../account/AccountContext";
import { isFaculty } from "../../utils";
export default function PreviewQuiz({ params }: { params: Promise<{ cid: string; qid: string }> }) {
  const { cid, qid } = use(params);
  const { currentUser } = useAccount();
  if (!isFaculty(currentUser)) return <p role="alert">Only faculty can preview quizzes. <Link className="text-blue-700" href={`/courses/${cid}/quizzes/${qid}`}>Back to the quiz</Link></p>;
  return <QuizTaker cid={cid} qid={qid} preview />;
}
