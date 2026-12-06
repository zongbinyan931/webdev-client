"use client";
import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/http";
import type { User } from "@/lib/types";
import * as client from "../client";
const empty: User = { _id: "", username: "", password: "", firstName: "", lastName: "", email: "", dob: "", role: "STUDENT", loginId: "", section: "", lastActivity: "", totalActivity: "" };
const roles = ["STUDENT", "TA", "FACULTY", "ADMIN"];
export default function UsersTable({ currentUser, onSaved }: { currentUser: User | null; onSaved?: (user: User) => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canEdit = !!currentUser && ["FACULTY", "ADMIN"].includes(currentUser.role);
  const load = useCallback(async () => setUsers(await client.findUsers({ role, name })), [role, name]);
  useEffect(() => {
    let active = true;
    client.findUsers({ role, name }).then((data) => { if (active) { setUsers(data); setError(""); } })
      .catch((error) => { if (active) setError(errorMessage(error)); });
    return () => { active = false; };
  }, [role, name]);
  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); } catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <div id="wd-users" className="space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <label>Name <input id="wd-filter-by-name" className="rounded border p-2" placeholder="First or last name" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Role <select id="wd-select-role" className="rounded border p-2" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All Roles</option>{roles.map((role) => <option key={role}>{role}</option>)}</select></label>
      <button disabled={busy} className="rounded border p-2" onClick={() => void run(load)}>Refresh users</button>
      {canEdit && <button id="wd-add-user" disabled={busy} className="rounded bg-blue-700 p-2 text-white" onClick={() => setDraft({ ...empty })}>+ Users</button>}
    </div>
    {error && <p role="alert" className="rounded bg-red-100 p-3 text-red-800">{error}</p>}
    {draft && <form id="wd-user-details" className="grid max-w-2xl gap-3 rounded border p-4" onSubmit={(event) => {
      event.preventDefault(); void run(async () => {
        const saved = draft._id ? await client.updateUser(draft) : await client.addUser(draft);
        onSaved?.(saved); await load(); setDraft(null);
      });
    }}>
      <h4>{draft._id ? "User details" : "New user"}</h4>
      {(["username", "firstName", "lastName", "email", "dob", "section", "loginId"] as const).map((key) => <label key={key} className="flex flex-wrap items-center gap-3">{({ username: "Username", firstName: "First name", lastName: "Last name", email: "Email", dob: "Date of birth", section: "Section", loginId: "Login ID" })[key]}
        <input id={`wd-user-${key}`} className="rounded border p-2" readOnly={!canEdit} type={key === "email" ? "email" : key === "dob" ? "date" : "text"} required={key === "username"} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
      </label>)}
      {canEdit && <label>Password <input id="wd-user-password" className="rounded border p-2" type="password" autoComplete="new-password" required={!draft._id} placeholder={draft._id ? "Leave blank to keep password" : "Password"} value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} /></label>}
      <label>Role <select id="wd-user-role" className="rounded border p-2" disabled={currentUser?.role !== "ADMIN"} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })}>{roles.map((role) => <option key={role}>{role}</option>)}</select></label>
      <div className="flex gap-3">
        {canEdit && <button disabled={busy} className="rounded bg-blue-700 p-2 text-white">Save user</button>}
        <button type="button" className="rounded border p-2" onClick={() => setDraft(null)}>Close</button>
      </div>
    </form>}
    <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{["Name", "Username", "Role", "Email", ...(canEdit ? ["Actions"] : [])].map((label) => <th key={label} className="p-2">{label}</th>)}</tr></thead>
      <tbody>{users.map((user) => <tr key={user._id} className="border-t odd:bg-neutral-50">
        <td className="p-2"><button className="text-blue-700 underline" disabled={busy} onClick={() => void run(async () => setDraft(await client.findUserById(user._id)))}>{`${user.firstName} ${user.lastName}`.trim() || user.username}</button></td>
        <td className="p-2">{user.username}</td><td className="p-2">{user.role}</td><td className="p-2">{user.email}</td>
        {canEdit && <td className="p-2"><button disabled={busy} className="text-red-700" onClick={() => {
          if (confirm(`Delete user ${user.username}?`)) void run(async () => { await client.deleteUser(user._id); if (draft?._id === user._id) setDraft(null); await load(); });
        }}>Delete</button></td>}
      </tr>)}</tbody></table></div>
    {!users.length && <p>No users match these filters.</p>}
  </div>;
}
