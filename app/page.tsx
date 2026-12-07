import Link from "next/link";
import { HTTP_SERVER } from "@/lib/http";
import "./(kambaz)/kambaz.css";

const REPOSITORIES = [
  { label: "Frontend (Next.js)", href: "https://github.com/zongbinyan931/webdev-client/tree/project" },
  { label: "Backend (Node.js, Express, MongoDB)", href: "https://github.com/zongbinyan931/-webdev-server/tree/project" },
];

export default function Landing() {
  return (
    <div id="wd-kambaz" className="max-w-2xl p-6">
      <h1 id="wd-landing">Kambaz Quizzes</h1>
      <p className="text-lg">Zongbin Yan · CS 5610-02 Web Development</p>
      <h2>Source code</h2>
      <ul>
        {REPOSITORIES.map(({ label, href }) => (
          <li key={href}>{label}: <a className="text-blue-700" href={href} target="_blank" rel="noreferrer">{href.replace("https://", "")}</a></li>
        ))}
      </ul>
      {HTTP_SERVER && <p>API server: <a className="text-blue-700" href={HTTP_SERVER}>{HTTP_SERVER}</a></p>}
      <p className="flex gap-4">
        <Link id="wd-landing-signin" className="rounded bg-red-600 px-4 py-2 text-white no-underline" href="/account/signin">Sign in</Link>
        <Link className="px-1 py-2 text-blue-700" href="/account/signup">Sign up</Link>
        <Link className="px-1 py-2 text-blue-700" href="/labs">Labs</Link>
      </p>
    </div>
  );
}
