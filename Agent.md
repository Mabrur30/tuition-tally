# TuitionTally

## What this is

A small web app for private tutors. Add students, mark daily attendance
with a short lesson note (topic taught, homework given), record fee
payments, and see the monthly due for each student.

## Data (keep it simple)

- Student: name, class, monthlyFee, guardianPhone
- Attendance: student, date, present (true/false), topic, homework
- Payment: student, amount, date, month

## Stack

React (Vite), Node.js, Express, MongoDB.

## How to run

- Server: cd server && npm install && npm run dev
- Client: cd client && npm install && npm run dev
- Demo data: npm run seed (in server)

## Folders

- client/ : React app
- server/ : Express API, models, routes
- prompts/ : saved prompts
- docs: PLAN.md, FEEDBACK.md, DEVLOG.md, DEPLOY.md

## Coding rules

- Keep functions small and clear.
- Use ESLint and Prettier. Run them before each commit.
- Validate all input on the server.
- Use clear names. Add comments only where the logic is not obvious.
- Commit small. Use feat:, fix:, docs:, test:, refactor:.

## AI must NOT

- Put secrets or keys in code. Use .env only.
- Add big features that are not in PLAN.md.
- Write code before showing a short plan and getting my approval.
- Use real student data. Demo data only.

## Working loop

Plan, approve, build one piece, run it, test it, commit.
