"use client";
import { useState } from "react";
import { HTTP_SERVER, errorMessage } from "@/lib/http";
import * as client from "./client";
export default function Connection() {
  const [result, setResult] = useState<client.ConnectionStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <section id="wd-mongo-connection">
    <h3>MongoDB connection</h3>
    {HTTP_SERVER ? <p>Express server: <a id="wd-lab6-server" href={HTTP_SERVER}>{HTTP_SERVER}</a> · <a href={`${HTTP_SERVER}/lab6/status`}>Connection status API</a></p> : <p role="alert">The server address is not configured.</p>}
    <button disabled={busy} onClick={async () => {
      setBusy(true); setError("");
      try { setResult(await client.status()); } catch (error) { setError(errorMessage(error)); }
      finally { setBusy(false); }
    }}>{busy ? "Checking…" : "Read connection status"}</button>
    {result && <div role="status"><p>{result.mongo ? "Connected to MongoDB" : "MongoDB is disconnected"}</p><pre>{JSON.stringify(result, null, 2)}</pre></div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
