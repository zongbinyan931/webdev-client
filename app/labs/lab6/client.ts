import { http } from "@/lib/http";
export interface Todo { _id: string; title: string; description: string; completed: boolean }
export interface ConnectionStatus { mongo: boolean; configured: boolean; note: string }
export const status = async () => (await http.get<ConnectionStatus>("/lab6/status")).data;
export const findTodos = async (completed?: boolean) => (await http.get<Todo[]>("/lab6/todos", { params: completed === undefined ? {} : { completed } })).data;
export const createTodo = async (title: string) => (await http.post<Todo>("/lab6/todos", { title, completed: false })).data;
export const updateTodo = async (todo: Todo) => (await http.put<Todo>(`/lab6/todos/${todo._id}`, todo)).data;
export const deleteTodo = async (id: string) => { await http.delete(`/lab6/todos/${id}`); };
