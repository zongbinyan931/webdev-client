"use client";
import { useState } from "react";
import { errorMessage } from "@/lib/http";
import * as client from "./client";
export default function Todos() {
  const [todos, setTodos] = useState<client.Todo[]>([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState<boolean | undefined>();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await action(); } catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  };
  const load = async (completed = filter) => { setTodos(await client.findTodos(completed)); setLoaded(true); };
  return <section id="wd-lab6-todos">
    <h3>Todos — Mongoose CRUD</h3>
    <p>Create a todo, edit its title, mark it complete, and refresh the list.</p>
    <button disabled={busy} onClick={() => void run(async () => { setFilter(undefined); setTodos(await client.findTodos()); setLoaded(true); })}>Find all</button>
    <button disabled={busy} onClick={() => void run(async () => { setFilter(true); await load(true); })}>Find completed</button>
    <button disabled={busy} onClick={() => void run(async () => { setFilter(false); await load(false); })}>Find incomplete</button>
    <form onSubmit={(event) => { event.preventDefault(); void run(async () => { await client.createTodo(title); setTitle(""); await load(); }); }}>
      <label>New todo <input required aria-label="New todo" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <button disabled={busy || !title.trim()}>Create</button>
    </form>
    {loaded && <p role="status">{todos.length} {filter === undefined ? "todos" : filter ? "completed todos" : "incomplete todos"}</p>}
    <ul className="lab6-todos">{todos.map((todo) => <li key={todo._id}>
      <input aria-label={`Title for ${todo.title}`} value={todo.title} onChange={(event) => setTodos(todos.map((item) => item._id === todo._id ? { ...item, title: event.target.value } : item))} />
      <label><input type="checkbox" checked={todo.completed} onChange={(event) => setTodos(todos.map((item) => item._id === todo._id ? { ...item, completed: event.target.checked } : item))} />Completed</label>
      <button disabled={busy || !todo.title.trim()} onClick={() => void run(async () => { await client.updateTodo(todo); await load(); })}>Save</button>
      <button disabled={busy} onClick={() => void run(async () => { await client.deleteTodo(todo._id); await load(); })}>Delete</button>
    </li>)}</ul>
    {error && <p role="alert">{error}</p>}
  </section>;
}
