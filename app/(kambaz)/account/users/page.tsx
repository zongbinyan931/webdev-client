"use client";
import Link from "next/link";
import { useAccount } from "../AccountContext";
import UsersTable from "./UsersTable";
export default function UsersPage() {
  const { currentUser, pending, refreshProfile } = useAccount();
  if (pending) return <p>Loading account…</p>;
  if (!currentUser) return <p><Link href="/account/signin">Sign in</Link> as an administrator to manage users.</p>;
  if (currentUser.role !== "ADMIN") return <p>An administrator account is required to open Users.</p>;
  return <div className="max-w-5xl p-4"><h1 className="mb-4 text-2xl font-semibold">Users</h1><UsersTable currentUser={currentUser} onSaved={(user) => { if (user._id === currentUser._id) void refreshProfile(); }} /></div>;
}
