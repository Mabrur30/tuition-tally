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
`DELETE /api/payments/:id`. The monthly due summary is available at
`GET /api/due?month=YYYY-MM` (defaults to the current month).
Tutors can register and log in at `POST /api/auth/register` and
`POST /api/auth/login`; `GET /api/auth/me` returns the signed-in user. All
student, attendance, payment, and due endpoints require a bearer token. The
`/health` endpoint remains public. Student, attendance, payment, and due data
are scoped to the logged-in tutor; records owned by another tutor are not
accessible.

## Requirements

- Node.js 20.19+ (Node.js 24 recommended)
- npm
- A MongoDB Atlas cluster

## Configure MongoDB

1. Copy `server/.env.example` to `server/.env`.
2. Replace `MONGODB_URI` with your MongoDB Atlas connection string and
   `JWT_SECRET` with a long, unique random value.
3. In Atlas, allow your development machine's IP address and create a database
   user with access to the app database.

Keep credentials in `server/.env`; it is excluded from Git. Do not commit the
Atlas connection string or JWT secret. The example JWT secret is only a
placeholder.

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

To replace the demo tutor's students, attendance, and payments with synthetic
demo data, run `npm run seed` from `server/`. The command uses the configured
app database, only replaces records owned by the demo tutor, and refuses to run
when `NODE_ENV=production`.

Open the local URL printed by Vite. The database health check is available at
`http://localhost:5000/health`.

## Code quality

Run `npm run lint` and `npm run format:check` from either `client/` or
`server/`. Use `npm run format` to apply Prettier formatting.
