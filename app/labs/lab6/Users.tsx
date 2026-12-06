"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { errorMessage } from "@/lib/http";
import type { User } from "@/lib/types";
import * as client from "@/app/(kambaz)/account/client";
import UsersTable from "@/app/(kambaz)/account/users/UsersTable";
export default function Users() {
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    client.profile().then((user) => { if (active) setUser(user); }).catch((error) => {
      if (active && !(axios.isAxiosError(error) && error.response?.status === 401)) setError(errorMessage(error));
    });
    return () => { active = false; };
  }, []);
  return <section id="wd-lab6-users">
    <h3>Users — queries and document CRUD</h3>
    {user ? <p>Signed in as {user.username} ({user.role}). <button disabled={busy} onClick={async () => {
      setBusy(true); setError("");
      try { await client.signout(); setUser(null); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
    }}>Sign out</button></p> : <>
      <p>Browse users below. Sign in as faculty or an administrator to create and edit users. <Link href="/account/signup">Create an account</Link></p>
      <form className="lab6-login" onSubmit={async (event) => {
        event.preventDefault(); setBusy(true); setError("");
        try { setUser(await client.signin(username, password)); setPassword(""); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
      }}>
        <label>Username <input required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label>Password <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button disabled={busy}>Sign in</button>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    <UsersTable key={user?._id || "signed-out"} currentUser={user} onSaved={(saved) => { if (saved._id === user?._id) setUser(saved); }} />
  </section>;
}
