# TuitionTally

TuitionTally is a web app for tutors to manage students, attendance, lesson
notes, and monthly fees.

The backend connects to MongoDB, exposes a health check, and provides student
CRUD routes at `/api/students`. Attendance can be marked or updated at
`POST /api/attendance`, listed by student at
`GET /api/attendance/student/:studentId`, and listed by day at
`GET /api/attendance/date/:date`. Payments can be recorded at
`POST /api/payments`, listed by student at
`GET /api/payments/student/:studentId`, listed by month at
`GET /api/payments/month/:month`, and deleted at
`DELETE /api/payments/:id`.

## Requirements

- Node.js 20.19+ (Node.js 24 recommended)
- npm
- A MongoDB Atlas cluster

## Configure MongoDB

1. Copy `server/.env.example` to `server/.env`.
2. Replace `MONGODB_URI` with your MongoDB Atlas connection string.
3. In Atlas, allow your development machine's IP address and create a database
   user with access to the app database.

Keep credentials in `server/.env`; it is excluded from Git. Do not commit the
Atlas connection string.

## Install and run

In one terminal:

```powershell
cd server
npm install
npm run dev
```

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open the local URL printed by Vite. The database health check is available at
`http://localhost:5000/health`.

## Code quality

Run `npm run lint` and `npm run format:check` from either `client/` or
`server/`. Use `npm run format` to apply Prettier formatting.
