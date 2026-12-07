# CS5610 Web Development

Zongbin Yan · CS 5610-02

The `project` branch contains the Kambaz Quizzes final project. Earlier assignments are on `main` (A1), `a2`–`a5`, and `ch6` (A6).

- Live client: https://webdev-client-git-project-zongbin-yans-projects.vercel.app
- API server: https://zongbin-webdev-server-project.onrender.com
- Server repository: https://github.com/zongbinyan931/-webdev-server/tree/project
- Requirements: https://kambaz.dev/2026/fall/webdev/project/quizzes

## Run locally

Start [webdev-server](https://github.com/zongbinyan931/-webdev-server/tree/project) with MongoDB on port 4000 first. Then:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 for the landing page, then sign in.

## Kambaz Quizzes

- Dashboard: faculty see the courses they created; students see the courses they are enrolled in and use Enrollments to enroll.
- Quizzes list: faculty add quizzes with + Quiz, publish or unpublish with the status icon, and use the ⋮ menu to edit, delete, publish, or sort by name, due date, or available date. Students see published quizzes with availability, due date, points, question count, and their last score.
- Quiz editor: the Details tab edits the title, description (rich text), and quiz settings; the Questions tab adds multiple-choice, true/false, and fill-in-the-blank questions. Save, Save & Publish, and Cancel follow the project requirements.
- Preview: faculty answer the quiz as a student would and see the incorrect answers and score. Preview answers are not saved.
- Taking a quiz: students start from the quiz details screen (with the access code when one is set). The server enforces availability dates, attempt limits, and time limits, grades each submission, and stores every attempt. Students see the score, date, and answers of their last attempt.

Sample accounts (password `123`):

| Username | Role |
| --- | --- |
| `iron_man` | Student |
| `nick_fury` | Faculty |
| `nick_fury_admin` | Administrator |

New accounts can choose the Student or Faculty role on the sign-up screen.

## Deployment

Vercel builds the `project` branch as a preview with `NEXT_PUBLIC_HTTP_SERVER` set to the project Render service in the Preview environment scoped to `project`. The A5 and A6 deployments are separate and unchanged.

## Check

```sh
npm run lint
npm run build
```

The server repository contains the MongoDB integration tests.
