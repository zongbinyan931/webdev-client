"use client";
import { create } from "zustand";
import type { Quiz } from "@/lib/types";
import * as client from "../courses/[cid]/quizzes/client";
// A response is applied only if it was requested in the current account session and, for course lists, is the
// newest request for that course. reset() starts a new session, so responses still in flight are discarded.
let session = 0;
let lastRequest = 0;
const newestRequest = new Map<string, number>();
export const useQuizzesStore = create<{
  quizzes: Quiz[];
  reset: () => void;
  loadQuizzes: (cid: string) => Promise<void>;
  createQuiz: (cid: string) => Promise<Quiz>;
  setPublished: (quiz: Quiz, published: boolean) => Promise<void>;
  deleteQuiz: (id: string) => Promise<void>;
}>((set) => ({
  quizzes: [],
  reset: () => { session++; newestRequest.clear(); set({ quizzes: [] }); },
  loadQuizzes: async (cid) => {
    const request = ++lastRequest;
    newestRequest.set(cid, request);
    // Drop the cached list first so another account's quizzes are never shown while this one loads.
    set((state) => ({ quizzes: state.quizzes.filter((item) => item.course !== cid) }));
    const quizzes = await client.findQuizzesForCourse(cid);
    if (newestRequest.get(cid) !== request) return;
    set((state) => ({ quizzes: [...state.quizzes.filter((item) => item.course !== cid), ...quizzes] }));
  },
  createQuiz: async (cid) => {
    const started = session;
    const quiz = await client.createQuiz(cid);
    if (started === session) set((state) => ({ quizzes: [...state.quizzes, { ...quiz, questionCount: 0 }] }));
    return quiz;
  },
  setPublished: async (quiz, published) => {
    const started = session;
    const saved = await client.updateQuiz(quiz._id, { published });
    if (started === session) set((state) => ({ quizzes: state.quizzes.map((item) => item._id === quiz._id ? { ...item, published: saved.published } : item) }));
  },
  deleteQuiz: async (id) => {
    const started = session;
    await client.deleteQuiz(id);
    if (started === session) set((state) => ({ quizzes: state.quizzes.filter((item) => item._id !== id) }));
  },
}));
