# CS5610 Web Development

Zongbin Yan

The `ch6` branch adds MongoDB persistence, the Chapter 6 labs, and administrator user management to Kambaz.

## Run locally

Start [webdev-server](https://github.com/zongbinyan931/-webdev-server/tree/ch6) with MongoDB on port 4000 first. Then:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000/labs/lab6 for connection status, todo CRUD, and user queries. Labs 1–6, Kambaz, both GitHub repositories, and the server are linked in the Labs sidebar.

Kambaz reads users, courses, modules, assignments, and enrollments from the server's MongoDB database. Zustand caches server responses for the UI. Account sessions are also stored in MongoDB. Users can sign in, edit profiles, manage course content as faculty, and enroll or unenroll as students.

Sample accounts (password `123`):

| Username | Role |
| --- | --- |
| `iron_man` | Student |
| `nick_fury` | Faculty |
| `nick_fury_admin` | Administrator |

Sign in as the administrator and open Account → Users to filter by role or name, load user details, create users, edit fields and roles, or delete users. The course People page shows only the people enrolled in that course.

## Deployment

Push `ch6` in both repositories. Deploy a separate ch6 Render service connected to MongoDB Atlas. In Vercel, set `NEXT_PUBLIC_HTTP_SERVER` to that service's HTTPS origin in the Preview environment scoped to `ch6`, then redeploy. Set the server's `CLIENT_URL` to this branch's exact Vercel origin.

Use the public ch6 branch preview for A6. Keep the A5 server and its Vercel environment variable unchanged. Submit the client preview and GitHub URLs at https://kambaz.dev/assignments/a6 after checking the live app.

## Check

```sh
npm run lint
npm run build
```

The server repository contains MongoDB integration tests, including a restart and persistence check.

Course chapter: https://kambaz.dev/book/ch6
