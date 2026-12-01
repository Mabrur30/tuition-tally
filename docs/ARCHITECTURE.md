# TuitionTally Architecture Guide

This guide describes the app source and repository documents reviewed during
this task. It does not include `.env` contents or credential values.
Environment-variable names below come from source and the README.

During the review, `Agents.md`, `PLAN.md`, `DEVLOG.md`, and `FEEDBACK.md` were
read. Git later showed these four files as deleted. At the user's direction,
they remain deleted. References to their contents below describe what was
read before deletion; the committed versions can be viewed with
`git show HEAD:<filename>`. `FEEDBACK.md` was empty when read.

## 1. One-page summary

TuitionTally is a web app for private tutors. A tutor can keep student details,
mark daily attendance, save a topic and homework note, record fee payments,
and review monthly dues. The app is designed to replace scattered tutoring
records with one account and one small web interface.

The main data belongs to a signed-in tutor. A student has a name, class or
grade, monthly fee, and guardian phone. Attendance and payment records point
to both a student and a tutor. The app has no parent account, SMS reminder,
file upload, or payment-gateway feature. Those items were outside the small
build target in the previously read `PLAN.md`.

The browser runs a React app built with Vite. It calls a Node.js and Express
API. The API uses Mongoose to store data in MongoDB. The README suggests
MongoDB Atlas for hosting, but the code accepts any MongoDB URI.

## 2. Architecture overview

This is a **client-server application**. The client and API are separate
projects with separate package manifests. The client makes **REST-style HTTP
requests** using JSON. Express routes validate the requests, check the signed-in
tutor, then use Mongoose models. Monthly due arithmetic lives in a small
service function. This is MVC-like, but there is no formal controller folder.

```mermaid
flowchart LR
  Browser --> React["React client"]
  React -->|"/api requests + Bearer token"| Express["Express API"]
  Express --> Helmet["Helmet + JSON parser"]
  Helmet --> Auth["Auth router"]
  Helmet --> Guard["requireAuth middleware"]
  Guard --> Routes["Students / Attendance / Payments / Due routes"]
  Routes --> Models["Mongoose models"]
  Routes --> Due["Monthly due service"]
  Models --> Mongoose["Mongoose connection"]
  Mongoose --> Atlas["MongoDB (Atlas is the documented host)"]
  Express --> Health["Public /health"]
```

In development, Vite forwards `/api` requests to `http://localhost:5000`.
Production hosting and routing are not configured in the repository. See
[vite.config.js](../client/vite.config.js) and [server/src/index.js](../server/src/index.js).

The API layers are:

1. **Express setup**: JSON parsing, Helmet, health check, and route mounting.
2. **Authentication**: register, login, current-user lookup, and JWT creation.
3. **Authentication middleware**: verifies the bearer JWT and sets
   `request.auth.userId`.
4. **Route handlers**: validate request data, enforce tutor ownership, and
   return JSON/status codes.
5. **Validation helpers**: check credentials, students, attendance, payments,
   months, and dates.
6. **Models**: define Mongoose fields, references, defaults, and indexes.
7. **Service**: calculates due amounts in memory from students and payments.

## 3. Tech stack

| Tool                 | What it does here                                                  | Why it fits this app                                                      | Alternative and trade-off                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React 19             | Renders pages and keeps form/page state with hooks.                | The screens contain forms, tables, dialogs, and changing records.         | Vue or Svelte could also do this. React has a large ecosystem, but this app must manage UI state and server data separately.                                           |
| Vite 8               | Runs the client in development and builds static production files. | It has a small config and a built-in development proxy.                   | Webpack or a full-stack framework could be used. Vite does not provide API hosting or server rendering here.                                                           |
| React Router 7       | Provides `BrowserRouter`, links, navigation, and redirects.        | It keeps page changes in browser history.                                 | A framework router could provide route-level loading, but this app selects pages in `App.jsx` instead of defining a route tree.                                        |
| Motion 14            | Animates the landing-page tally and floating inputs.               | It supports the existing animated interactions and reduced-motion checks. | CSS transitions need less JavaScript, but would require rewriting these interactions.                                                                                  |
| Node.js 20.19+       | Runs the API. The README recommends Node 24.                       | The client and server use JavaScript.                                     | Other server runtimes work, but would add a second language/runtime.                                                                                                   |
| Express 5            | Mounts middleware and REST routes.                                 | The routes are small and map directly to the app's resource areas.        | Fastify or NestJS are alternatives. Express is simple, but supplies less structure and input validation by itself.                                                     |
| MongoDB + Mongoose 9 | Stores documents and defines schemas, references, and indexes.     | The records are small documents linked by IDs.                            | PostgreSQL is a reasonable alternative. A relational database offers stronger relational constraints, while this code uses document references and application checks. |
| bcrypt 6             | Hashes and checks account passwords.                               | Passwords are not stored as plain text.                                   | Argon2 is another password-hashing choice. bcrypt has an explicit 72-byte input limit in this code.                                                                    |
| jsonwebtoken 9       | Creates and verifies signed bearer tokens.                         | The API can identify a tutor without a server-side session table.         | Server sessions are easier to revoke centrally, but need session storage. JWTs here expire after eight hours and are not revocable by a server logout route.           |
| ESLint + Prettier    | Check JavaScript and JSX rules and formatting.                     | Both projects already have configs and scripts.                           | TypeScript or stricter type-aware checks could catch more mistakes, but the source is JavaScript.                                                                      |

`@fluentui/react-button`, `@fluentui/react-provider`, and
`@fluentui/react-theme` appear in the client manifest, but no imports from
`@fluentui` were found under `client/src`. They may be unused dependencies.
See [client/package.json](../client/package.json).

## 4. Folder structure

Important paths in the current repository:

```text
.
├── README.md                         Product summary, setup, and API overview
├── docs/ARCHITECTURE.md              This guide; newly added
├── prompts/prompts/                  Two saved setup/task prompts
├── skill/taste.md                    Design guidance; not runtime code
├── client/
│   ├── package.json                  Client scripts and dependencies
│   ├── vite.config.js                React plugin and local API proxy
│   ├── index.html                    Vite HTML entry point
│   ├── public/                       Logo and browser icon assets
│   └── src/
│       ├── main.jsx                  React root and BrowserRouter
│       ├── App.jsx                   Auth state, page selection, and student UI
│       ├── AuthPage.jsx               Login and registration form
│       ├── AttendancePage.jsx         Calendar, daily marking, notes, history
│       ├── PaymentsPage.jsx           Payment form and student payment history
│       ├── DuePage.jsx                Monthly due table and filters
│       ├── LandingPage.jsx             Marketing sections and account links
│       ├── api/
│       │   ├── request.js             Fetch wrapper, bearer token, 401 handling
│       │   ├── auth.js                Auth API calls
│       │   ├── students.js            Student API calls
│       │   ├── attendance.js          Attendance API calls
│       │   ├── payments.js            Payment API calls
│       │   └── due.js                 Monthly due API call
│       ├── components/landing/
│       │   └── TallyHero.jsx          Interactive sample tally
│       ├── components/ui/
│       │   ├── FloatingInput.jsx      Animated labeled input
│       │   ├── ConfirmDialog.jsx      Native delete confirmation dialog
│       │   ├── LoadingSpinner.jsx     Loading status UI
│       │   └── Toast.jsx              Timed status/error message
│       ├── utils/formatMoney.js        BDT display formatter
│       └── *.css                       Global and page/component styles
└── server/
    ├── package.json                  API scripts and dependencies
    ├── src/
    │   ├── index.js                  Express setup and route mounting
    │   ├── db.js                     MongoDB connection and safe error text
    │   ├── middleware/requireAuth.js Bearer-token verification
    │   ├── models/
    │   │   ├── User.js               Tutor account schema
    │   │   ├── Student.js            Student and owner schema
    │   │   ├── Attendance.js         Daily record and unique index
    │   │   └── Payment.js            Payment schema
    │   ├── routes/
    │   │   ├── auth.js               Registration, login, current user
    │   │   ├── students.js           Student CRUD
    │   │   ├── attendance.js         Daily attendance
    │   │   ├── payments.js           Payment records
    │   │   └── due.js                Monthly due endpoint
    │   ├── services/monthlyDue.js    Due calculation
    │   ├── validation/
    │   │   ├── auth.js               Credential checks
    │   │   ├── student.js            Student checks
    │   │   ├── attendance.js         Attendance checks
    │   │   ├── payment.js            Payment and month checks
    │   │   └── date.js               Real calendar-day parsing
    │   └── seed.js                   Synthetic demo-data generator
    └── test/
        ├── auth.routes.test.js       Auth and JWT behavior
        ├── students.routes.test.js   Student routes and owner scoping
        ├── student.validation.test.js Student input cases
        ├── attendance.routes.test.js Attendance and upsert behavior
        ├── payments.routes.test.js  Payment routes and validation
        ├── due.routes.test.js       Due route, month, and owner filters
        ├── monthly-due.test.js      Due calculation edge cases
        ├── db.test.js               Connection setup and error redaction
        └── seed.test.js             Synthetic seed and cleanup behavior
```

There is no `DEPLOY.md` or root `package.json`. The README refers to a `docs/`
folder and documents that were previously at the repository root; the current
`docs/` folder was created for this guide. Install and run each project from
its own folder. `client/README.md` is the standard Vite starter text, not
project-specific instructions.

## 5. Data model

All four schemas use Mongoose timestamps, so MongoDB documents also receive
`createdAt` and `updatedAt`.

| Model        | Fields and rules                                                                                                                                                                                                                                                                                         | Indexes and relationships                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `User`       | `name`: required String, trimmed, max 100. `email`: required String, trimmed, lowercased, max 254. `passwordHash`: required String, excluded from normal queries by `select: false`.                                                                                                                     | `email` has a unique index from `unique: true`. It is the tutor/account record. |
| `Student`    | `tutor`: required ObjectId reference to `User`. `name`: required trimmed String, max 100. `class`: required trimmed String, max 50. `monthlyFee`: required Number, minimum 0. `guardianPhone`: required trimmed String, max 25.                                                                          | `tutor` has an index. One tutor can own many students.                          |
| `Attendance` | `tutor`: required ObjectId reference to `User`. `student`: required ObjectId reference to `Student`. `date`: required Date. `present`: required Boolean. `topic` and `homework`: trimmed Strings, max 500, default empty string; they are not required.                                                  | `tutor` has an index. A unique compound index covers `{ student: 1, date: 1 }`. |
| `Payment`    | `tutor`: required ObjectId reference to `User`. `student`: required ObjectId reference to `Student`. `amount`: required Number, minimum `Number.MIN_VALUE`. `date`: required Date. `month`: required String matching `YYYY-MM` with months 01–12. `note`: trimmed String, max 500, default empty string. | `tutor` has an index. No other payment index is declared in the model.          |

There is no separate `Tutor` model. A `User` is the tutor. Attendance and
payment records repeat the tutor reference as well as the student reference so
their queries can scope directly to the signed-in tutor.

The attendance unique index makes it impossible to store two records for the
same student and day. `POST /api/attendance` uses an upsert with the same
student/date key, so marking again updates the existing record. The index does
not include `tutor`; student IDs are globally unique MongoDB IDs, and the route
also verifies that the student belongs to the authenticated tutor.

```mermaid
erDiagram
  USER ||--o{ STUDENT : owns
  USER ||--o{ ATTENDANCE : tutor
  STUDENT ||--o{ ATTENDANCE : has
  USER ||--o{ PAYMENT : tutor
  STUDENT ||--o{ PAYMENT : has
  USER {
    ObjectId id PK
    String name
    String email UK
    String passwordHash
  }
  STUDENT {
    ObjectId id PK
    ObjectId tutor FK
    String name
    String class
    Number monthlyFee
    String guardianPhone
  }
  ATTENDANCE {
    ObjectId id PK
    ObjectId tutor FK
    ObjectId student FK
    Date date
    Boolean present
    String topic
    String homework
  }
  PAYMENT {
    ObjectId id PK
    ObjectId tutor FK
    ObjectId student FK
    Number amount
    Date date
    String month
    String note
  }
```

Source: [models](../server/src/models/), with request checks in
[server/src/validation/](../server/src/validation/).

## 6. Modules

### Auth

**Purpose.** Create tutor accounts, sign in, and return the current tutor.
Password hashes are created with bcrypt using 12 rounds. The API returns a
public user object with `id`, `name`, and `email`, plus an eight-hour JWT.

| Method and path           | Who can call it                                                           | Request and response                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /api/auth/register` | Public; limited to five auth attempts per 15 minutes by the auth limiter. | Body: `name`, `email`, `password`. Returns `201` with `{ token, user }`.                                                                   |
| `POST /api/auth/login`    | Public; same limiter.                                                     | Body: `email`, `password`. Returns `200` with `{ token, user }`. Unknown email and wrong password both return `401` with the same message. |
| `GET /api/auth/me`        | Valid bearer JWT.                                                         | No body. Returns `{ user }`; invalid or missing account returns `401`.                                                                     |

Registration requires a trimmed name up to 100 characters. Email is trimmed,
lowercased, checked by a simple pattern, and limited to 254 characters.
Passwords must be 8–72 UTF-8 bytes. Registration rejects duplicate email with
`409`. The User schema also has a unique email index, and the route handles a
duplicate-key race.

The client form is [AuthPage.jsx](../client/src/AuthPage.jsx). It calls
[client/src/api/auth.js](../client/src/api/auth.js), saves the token through
[client/src/api/request.js](../client/src/api/request.js), and tells `App` to
navigate to Students. Tests are in
[auth.routes.test.js](../server/test/auth.routes.test.js).

**Limits.** There is no password reset, email verification, refresh-token
flow, server-side logout/revocation, or user-role system. Client logout only
removes the stored token.

### Students

**Purpose.** Create and maintain the tutor's student list.

| Method and path            | Who can call it      | Request and response                                                                          |
| -------------------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `GET /api/students`        | Authenticated tutor. | No body. Returns that tutor's student documents.                                              |
| `POST /api/students`       | Authenticated tutor. | Body: `name`, `class`, `monthlyFee`, `guardianPhone`. Returns `201` and the created document. |
| `PUT /api/students/:id`    | Authenticated owner. | Full student body. Returns `200` and the updated document.                                    |
| `DELETE /api/students/:id` | Authenticated owner. | No body. Returns `204`; invalid IDs return `400`; missing or foreign IDs return `404`.        |

The server trims text. Name and class are required and length-limited. Monthly
fee must be a finite non-negative number. Guardian phone must contain 7–15
digits and use only the accepted phone characters. The tutor ID always comes
from the JWT, not the request body.

The student UI lives inside `App.jsx`: `StudentForm` and `StudentList`. It
supports add, full update, delete confirmation, search by name, and refresh.
Tests: [students.routes.test.js](../server/test/students.routes.test.js) and
[student.validation.test.js](../server/test/student.validation.test.js).

**Limits.** There is no age field, pagination, server-side search, or sorting.
Deleting a student does not delete its attendance or payment documents.

### Attendance

**Purpose.** Save one present/absent record per student and date, plus optional
lesson and homework notes.

| Method and path                          | Who can call it                            | Request and response                                                                                                                               |
| ---------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/attendance`                   | Authenticated tutor who owns the student.  | Body: `studentId`, `date` (`YYYY-MM-DD`), `present` Boolean, optional `topic` and `homework`. Returns the upserted attendance document with `200`. |
| `GET /api/attendance/student/:studentId` | Authenticated tutor who owns that student. | No body. Returns records newest first. Invalid ID is `400`; missing or foreign student is `404`.                                                   |
| `GET /api/attendance/date/:date`         | Authenticated tutor.                       | No body. Returns that tutor's records for a real `YYYY-MM-DD` date. Invalid date is `400`.                                                         |

Topic and homework must be strings when supplied and are limited to 500
characters. Dates are parsed as real calendar days at UTC midnight. The
attendance screen first loads students and the selected date, then loads each
student's history. Clicking Present/Absent sends a POST. Saving lesson notes
sends another POST to the same upsert route. The UI sends empty notes when
marking absent; the API validator does not itself forbid notes on an absent
record.

Client page: [AttendancePage.jsx](../client/src/AttendancePage.jsx). API
wrapper: [client/src/api/attendance.js](../client/src/api/attendance.js).
Tests: [attendance.routes.test.js](../server/test/attendance.routes.test.js).

**Limits.** There is no attendance export, report download, or bulk marking.
The history request loads all attendance for a student before the client
shows its first five present lessons.

### Payments

**Purpose.** Record a payment against one student and view or delete that
student's payment records.

| Method and path                        | Who can call it                            | Request and response                                                                                                            |
| -------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/payments`                   | Authenticated tutor who owns the student.  | Body: `studentId`, positive `amount`, real `date`, `month` (`YYYY-MM`), optional `note`. Returns `201` with the created record. |
| `GET /api/payments/student/:studentId` | Authenticated tutor who owns that student. | No body. Returns newest-first records. Invalid ID is `400`; missing or foreign student is `404`.                                |
| `GET /api/payments/month/:month`       | Authenticated tutor.                       | No body. Returns that tutor's records for the month. Invalid month is `400`.                                                    |
| `DELETE /api/payments/:id`             | Authenticated owner.                       | No body. Returns `204`; invalid ID is `400`; missing or foreign payment is `404`.                                               |

The amount must be a finite number greater than zero. Notes are limited to 500
characters. Payment `date` and `month` are validated separately; the server
does not check that they refer to the same month.

The form and history are in
[PaymentsPage.jsx](../client/src/PaymentsPage.jsx). Calls use
[client/src/api/payments.js](../client/src/api/payments.js). Tests:
[payments.routes.test.js](../server/test/payments.routes.test.js).

**Limits.** There is no edit route, payment gateway, receipt, refund, or
automatic allocation across months. A tutor chooses the month that the
payment applies to.

### Monthly Due

**Purpose.** Calculate the selected month's fees, collected amount, and
remaining dues for all of the tutor's current students.

| Method and path              | Who can call it                           | Request and response                                                                                                                                        |
| ---------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/due?month=YYYY-MM` | Authenticated tutor. `month` is optional. | Returns `{ month, students, totalFees, totalCollected, totalDue }`. If omitted, the API uses the server's current local month. Invalid month returns `400`. |

The route loads the tutor's students and payments for that month in parallel.
It calls `calculateMonthlyDue` to produce the result. The client page is
[DuePage.jsx](../client/src/DuePage.jsx); it sorts rows by due amount and has
All, Unpaid, Partial, and Paid filters. Tests:
[due.routes.test.js](../server/test/due.routes.test.js) and
[monthly-due.test.js](../server/test/monthly-due.test.js).

**Limits.** The current student monthly fee is used even for a past month.
There is no fee history, proration, attendance-based fee, or currency setting.

### Landing and UI

**Purpose.** Explain the product, offer login/register links, and show an
interactive sample tally. Shared UI pieces include animated inputs, loading
spinners, toast messages, and native confirmation dialogs.

There are no landing-page API routes. The optional Try the demo button calls
the normal login endpoint if the client demo settings enable it. `TallyHero`
uses fixed sample tile content; it is not live student or payment data.

The page and hero are
[LandingPage.jsx](../client/src/LandingPage.jsx) and
[TallyHero.jsx](../client/src/components/landing/TallyHero.jsx). Shared
components are under [client/src/components/ui/](../client/src/components/ui/).
Motion components use `useReducedMotion` in the hero and floating input.

**Limits.** There are no browser or component tests in the client project.
The sample board is illustrative, not connected to the tutor's records.

### Seed script

**Purpose.** Replace one demo tutor's student, attendance, and payment data
with synthetic sample data.

There are no HTTP routes. Run `npm run seed` from `server/`. The script makes
20 students, recent attendance records, and current/previous-month payments.
It hashes the demo account password. It deletes only records whose `tutor`
matches that demo tutor before inserting replacement data.

Safety checks reject production mode, MongoDB system database names, and
unexpected collection names. Tests:
[seed.test.js](../server/test/seed.test.js).

**Limits.** The seed account is fixed in source; do not treat it as a
production account. Seeding changes the configured database's demo-tutor data.

## 7. Request flow

### (a) Login

1. The user submits the form in `AuthPage.handleSubmit`.
2. `AuthPage` calls `login` from `client/src/api/auth.js`.
3. `apiRequest` sends JSON to `POST /api/auth/login`.
4. `server/src/routes/auth.js` validates the email and password.
5. The route reads the user, selects `passwordHash`, and checks it with
   `bcrypt.compare`.
6. `createToken` signs the user ID into the JWT subject with an eight-hour
   expiry.
7. The API returns `{ token, user }`. The client stores the token and calls
   `App.handleAuthenticated`, which navigates to `/app/students`.

```mermaid
sequenceDiagram
  actor Tutor
  participant Form as AuthPage
  participant Client as apiRequest
  participant API as Express auth route
  participant DB as MongoDB
  Tutor->>Form: Submit credentials
  Form->>Client: login(credentials)
  Client->>API: POST /api/auth/login
  API->>DB: Find user and passwordHash
  API-->>Client: token and public user
  Client-->>Form: Authentication result
  Form-->>Tutor: Store token and open Students
```

Evidence: [AuthPage.jsx](../client/src/AuthPage.jsx),
[client/src/api/request.js](../client/src/api/request.js),
[server/src/routes/auth.js](../server/src/routes/auth.js).

### (b) Mark attendance and save a lesson note

1. `AttendancePage.loadAttendance` loads the student list and selected date.
   It also loads each student's history.
2. Clicking Present calls `saveAttendance(studentId, true)`.
3. `markAttendance` sends `POST /api/attendance` with the date and current
   notes (empty if there are none).
4. The route validates the request and checks that the student belongs to the
   JWT tutor.
5. The route upserts by student, date, and tutor. The unique student/date
   index prevents a second record for that student and day.
6. The page updates the daily record and history. After entering topic and
   homework, Save lesson calls the same route again with the notes.

```mermaid
sequenceDiagram
  actor Tutor
  participant Page as AttendancePage
  participant Client as attendance API helper
  participant Guard as requireAuth
  participant Route as attendance route
  participant DB as MongoDB
  Tutor->>Page: Mark present, then save notes
  Page->>Client: markAttendance(data)
  Client->>Guard: POST /api/attendance + JWT
  Guard->>Route: request.auth.userId
  Route->>DB: Check student owner; upsert record
  DB-->>Page: Attendance document
  Page-->>Tutor: Update status, history, and toast
```

Evidence: [AttendancePage.jsx](../client/src/AttendancePage.jsx),
[server/src/routes/attendance.js](../server/src/routes/attendance.js),
[server/src/models/Attendance.js](../server/src/models/Attendance.js).

### (c) Load the monthly due page

1. `App` selects `DuePage` for `/app/due`.
2. `DuePage` starts `loadDue` when the selected month changes.
3. `getMonthlyDue` calls `GET /api/due?month=...`.
4. `apiRequest` adds the bearer token. `requireAuth` verifies it.
5. The due route validates the month and loads this tutor's students and
   payments for that month.
6. `calculateMonthlyDue` builds each row and totals.
7. The client renders the summary and filtered table.

```mermaid
sequenceDiagram
  actor Tutor
  participant Page as DuePage
  participant Client as getMonthlyDue
  participant Guard as requireAuth
  participant Route as due route
  participant Service as calculateMonthlyDue
  participant DB as MongoDB
  Tutor->>Page: Open page or choose month
  Page->>Client: Load selected month
  Client->>Guard: GET /api/due + JWT
  Guard->>Route: Verified tutor ID
  Route->>DB: Load tutor students and month payments
  DB-->>Route: Two result sets
  Route->>Service: Calculate rows and totals
  Service-->>Page: Monthly due JSON
```

Evidence: [DuePage.jsx](../client/src/DuePage.jsx),
[server/src/routes/due.js](../server/src/routes/due.js),
[server/src/services/monthlyDue.js](../server/src/services/monthlyDue.js).

## 8. Security

- **Password storage:** `bcrypt.hash` stores a hash, not the submitted
  password. Login selects the hidden hash and uses `bcrypt.compare`.
- **JWT:** the API signs an HS256 token with the user ID in `sub`; expiry is
  eight hours. Middleware verifies the same algorithm and requires a string
  subject.
- **Route protection:** `requireAuth` is mounted before attendance, due,
  payment, and student routers. Register and login are public. `/health` is
  public.
- **Tutor scoping:** queries use the verified tutor ID. A student update or
  delete query includes both `_id` and `tutor`; no match returns `404`.
  Attendance and payment routes check student ownership before creating or
  listing records. Due queries filter both students and payments by tutor.
  This also makes a foreign resource ID return the same not-found status as a
  missing ID.
- **Validation:** server helpers validate object IDs, dates, months, amounts,
  names, phone values, and note lengths. The client is not the security
  boundary.
- **Security headers and rate limiting:** `helmet()` is installed globally.
  Register and login share a limit of five requests per 15 minutes. Other API
  routes have no rate limiter in the checked-in code.
- **Secrets:** the README says to keep server credentials in `server/.env`.
  `.gitignore` excludes `.env` and `.env.*`, except `.env.example`. The server
  reads `MONGODB_URI`, `JWT_SECRET`, and `PORT`; missing database or JWT
  settings stop startup. `db.js` redacts URI/password-like text from
  connection errors. No `.env` file or `.env.example` contents were read for
  this guide.
- **Important client-secret warning:** `VITE_DEMO_EMAIL` and
  `VITE_DEMO_PASSWORD` are read by browser code. Vite `VITE_` variables are
  client-side build inputs, not private server secrets. Never put a valuable
  credential in them.

### Not covered yet

There is no email verification, password reset, refresh token, server-side
token revocation, role system, audit log, or custom CORS policy. The client
stores its bearer token in `sessionStorage`, which JavaScript can read; an XSS
bug could expose it. There is no explicit request-body size limit or
production HTTPS/hosting configuration in the app. Helmet is enabled, but the
repository does not show a custom security-header policy.

## 9. Monthly due calculation

For each payment, the service rounds `amount * 100` to integer cents and adds
it to that student's paid total. It rounds the current `monthlyFee` the same
way. For each student:

```text
due = max(monthlyFee - paid, 0)
```

`totalFees` is the sum of current monthly fees. `totalCollected` is the sum of
the fetched payments that match the current tutor's student IDs.
`totalDue` is the sum of each student's non-negative due. Rows are sorted by
due, highest first.

Status rules:

- `unpaid`: paid amount is zero and due is positive.
- `partial`: paid amount is positive and due is positive.
- `paid`: due is zero. This includes overpayment and a zero-fee student with
  no payment.
- **No payments:** every positive-fee student is unpaid; due equals fee.
- **Overpayment:** due is capped at zero, but all paid money remains in
  `paid` and `totalCollected`.
- **Zero fee:** due is zero, so status is paid even if nothing was collected.

The route fetches only payments for the requested month, but it does not
reconcile `Payment.date` against `Payment.month`. Payments are fetched
separately from students. If a student is deleted while its payments remain,
those orphaned records remain in storage and can appear in the monthly payment
list, but `calculateMonthlyDue` does not add them to a student row or to
`totalCollected`.

Tests cover unpaid, partial and multiple payments, fully paid, overpaid,
zero-fee, no-payment, empty-student, route month validation, default month,
and tutor scoping. See [monthly-due.test.js](../server/test/monthly-due.test.js),
[due.routes.test.js](../server/test/due.routes.test.js), and
[monthlyDue.js](../server/src/services/monthlyDue.js).

## 10. Client architecture

- **Entry and navigation:** `main.jsx` mounts React inside `BrowserRouter`.
  `App.jsx` reads the path with `useLocation` and selects Landing, Auth,
  Students, Attendance, Payments, or Due. Redirects use `Navigate`.
  Students is implemented inside `App.jsx`; the other product pages have
  their own component files.
- **State:** local React hooks hold user, loading, errors, toasts, form values,
  selected dates/months, and records. There is no Redux, Context-based data
  store, or query cache.
- **API helper:** `apiRequest` calls `fetch`, sets JSON content type when a
  body exists, parses JSON responses, and throws an `Error` for non-2xx
  responses.
- **Token handling:** `setAuthToken` keeps a module-level copy and writes to
  `sessionStorage` under the key `tuitiontally-token`. Requests add
  `Authorization: Bearer ...` when a token exists. A `401` clears the token
  and dispatches `tuitiontally:unauthorized`; `App` listens and navigates to
  login.
- **Animated input:** `FloatingInput` wraps an input and animates each label
  letter upward while focused or populated. It uses Motion's reduced-motion
  hook. The attendance lesson note fields use ordinary labeled controls.
- **Hero:** `TallyHero` contains static sample tiles, selectable category
  tabs, a tally dock, animated headline, pointer glow, and reduced-motion and
  visibility checks. Its sample values are not loaded from the API.
- **Build:** `npm run build` in `client/` runs Vite and writes static files to
  `client/dist/`. The server runs directly with Node; it has no compile step.

## 11. Testing and quality

The server uses Node's built-in `node:test` and `node:assert/strict`. Route
tests start a local Express server and inject fake model methods. They exercise
HTTP status, response shape, validation, sorting, owner filters, and
upsert behavior without connecting to a real MongoDB server. `db.test.js`
stubs `mongoose.connect`. Monthly due tests call the pure service directly.
Seed tests test generated data and mocked deletion filters.

The backend test run during this documentation task passed **47 of 47 tests**:

```powershell
cd server
npm test
```

Useful scripts:

- `npm run lint` and `npm run format:check` from either `client/` or `server/`.
- `npm run format` applies Prettier formatting in that project.
- Client: `npm run build`, `npm run dev`, and `npm run preview`.
- Server: `npm run dev`, `npm start`, `npm test`, and `npm run seed`.

There are no checked-in client unit, component, browser, or end-to-end tests.
There are no integration tests against a live MongoDB instance. Rate-limit
behavior and actual hosted deployment are not tested.

## 12. Deployment plan

### Local run

1. Install Node.js 20.19 or newer; the README recommends Node 24.
2. Configure MongoDB and the server settings in a local `server/.env`.
   Variable names used by source are `MONGODB_URI`, `JWT_SECRET`, and
   optional `PORT` (defaults to 5000).
3. From `server/`, run `npm install` and `npm run dev`.
4. From `client/`, run `npm install` and `npm run dev`.
5. Open the Vite URL. The client proxy sends `/api` to port 5000.
6. To seed synthetic demo records, run `npm run seed` from `server/`.

The optional landing-page demo reads `VITE_DEMO_MODE`, `VITE_DEMO_EMAIL`, and
`VITE_DEMO_PASSWORD` in browser code. Those values must not be treated as
secret. Actual `.env` and `.env.example` contents were not inspected.

### Build and hosting idea

Run `npm run build` from `client/`; serve `client/dist/` as static files. Run
the API with `npm start` from `server/`. Use MongoDB Atlas as the data host if
following the README. A static web host for the client plus a small Node host
for Express is the deployment idea in `PLAN.md`. A same-origin reverse proxy
or an explicit production API/CORS setup is still needed; the checked-in Vite
proxy is for development.

The previously read `PLAN.md` estimates **US$0–25 per month**, but marks it
as an assumption that needs current provider prices and free-tier limits
checked. This repository has no `DEPLOY.md`, hosting config, container file,
CI workflow, or production deployment script.

## 13. Design decisions and trade-offs

These are observed choices in the code. The repository does not document a
formal decision record for each one.

1. **Separate client and server projects.** Each has its own package manifest
   and scripts. This keeps browser code separate, but needs two dev processes.
2. **REST resource routes.** Students, attendance, payments, and due have
   focused URLs. This is easy to inspect, but clients may need several calls.
3. **One user is one tutor workspace.** A user owns students and related
   records. This is simple, but has no organization or staff roles.
4. **MongoDB documents with Mongoose references.** This maps directly to
   records with optional notes. Referential cleanup is handled by application
   code and is currently incomplete.
5. **Tutor ID is stored on each business record.** Queries can filter by
   owner. The cost is repeating the reference on attendance and payments.
6. **JWT bearer authentication.** The API is stateless between requests.
   Tokens are harder to revoke than server sessions.
7. **Token in `sessionStorage`.** The client can add it to API headers without
   a cookie flow. JavaScript can read it, so XSS protection matters.
8. **One attendance record per student/day.** A unique index plus upsert
   makes repeat marking update the day. It does not keep a history of edits.
9. **Monthly due is calculated, not stored.** The screen reflects current
   student fees and selected-month payments. There is no historical fee
   snapshot.
10. **Synthetic seed data.** The seed gives a tutor a realistic-looking test
    dataset without real student records. It must be run only against a
    suitable non-production database.

## 14. Limitations and future work

| Limitation visible in code                                                         | Short next step                                                                                            |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| No client automated tests.                                                         | Add focused tests for login, attendance note save, and due rendering.                                      |
| No live database integration tests.                                                | Add a disposable test database setup, then keep route tests fast with mocks.                               |
| Student deletion leaves related records.                                           | Choose a documented policy: cascade delete, archive, or block deletion when records exist.                 |
| Old monthly dues use the student's current fee.                                    | If historical accuracy matters, store fee changes by effective month.                                      |
| Payment `date` and `month` can disagree.                                           | Decide whether to reject mismatches or explicitly allow backdated allocation.                              |
| Orphan payments remain after student deletion and are not represented in due rows. | Choose a cleanup/archive policy and explain how old payment history should remain visible.                 |
| `VITE_DEMO_PASSWORD` is browser-side configuration.                                | Avoid placing a production credential in Vite variables; use a limited demo account or a server-only flow. |
| Auth has no password reset, email verification, or revocation.                     | Define the account recovery and session policy before public use.                                          |
| Lists have no pagination.                                                          | Add pagination when tutor data volumes require it.                                                         |
| Production hosting and CORS are not configured.                                    | Select a host, add a production API origin/reverse proxy, HTTPS, and environment setup.                    |
| Business assumptions in the previously read `PLAN.md` are unverified.              | Talk to local tutors and test willingness to pay before treating the price or problem as proven.           |
| Guardian phone and student records need a privacy policy.                          | Define access, retention, backup, and deletion rules before real-data launch.                              |

## 15. Glossary

1. **REST:** A way to expose resources through HTTP paths and methods.
2. **API:** The interface one program uses to request work from another.
3. **Client:** The browser app a tutor sees and uses.
4. **Server:** The Node.js process that handles API requests.
5. **Route:** A method and URL handled by the Express app.
6. **Middleware:** A function that runs during a request before or after a route.
7. **JWT:** A signed token that carries claims such as the tutor's user ID.
8. **Hashing:** One-way transformation used to store a password safely.
9. **bcrypt:** The library used here to hash and compare passwords.
10. **Mongoose:** The Node library that connects models to MongoDB.
11. **ODM:** Object-document mapper; it maps JavaScript objects to database documents.
12. **Schema:** The rules for fields in a model's documents.
13. **Model:** The Mongoose interface used to create and query one document type.
14. **Document:** One MongoDB record.
15. **ObjectId:** MongoDB's identifier type, used for users and linked records.
16. **Reference:** An ID field that points from one document to another.
17. **Index:** A database structure that can speed up lookups or enforce a rule.
18. **Unique index:** An index that rejects duplicate indexed values.
19. **Tenant scoping:** Filtering records so one account sees only its own data.
20. **Validation:** Checking input before using or storing it.
21. **Upsert:** Update a matching record, or insert one if no match exists.
22. **Bearer token:** A token sent in the `Authorization` request header.
23. **`sessionStorage`:** Browser storage for a page session, readable by JavaScript.
24. **Vite proxy:** Development forwarding from the client server to the API server.
25. **CORS:** Browser rules for requests between different website origins; this app has no explicit CORS middleware.
26. **HTTP 400:** The request data or format is invalid.
27. **HTTP 401:** Authentication is missing or invalid.
28. **HTTP 404:** The requested record was not found or is not owned by this tutor.
29. **HTTP 409:** The request conflicts with existing data, such as a duplicate email.
30. **HTTP 429:** Too many requests were made within the rate-limit window.
31. **HTTP 503:** A service is unavailable; `/health` uses it when MongoDB is disconnected.
32. **Rate limit:** A cap on how many requests a client can make in a period.

## 16. Likely questions and short answers

### Architecture

**1. Is this a monolith or a client-server app?**  
It is a client-server app with separate client and server projects. The client calls the Express API over HTTP. Evidence: [client/vite.config.js](../client/vite.config.js), [server/src/index.js](../server/src/index.js).

**2. Is the API REST?**  
It uses REST-style resource paths and HTTP methods such as GET, POST, PUT, and DELETE. It sends JSON and uses HTTP status codes. Evidence: [server/src/routes/](../server/src/routes/).

**3. Where is the application business logic?**  
Most rules are in route handlers and validation helpers. Monthly due arithmetic is separated into a small service. Evidence: [server/src/routes/](../server/src/routes/), [server/src/services/monthlyDue.js](../server/src/services/monthlyDue.js).

**4. Where is routing defined?**  
The client selects pages from the URL in `App.jsx`. Express mounts API routers in `server/src/index.js`. Evidence: [client/src/App.jsx](../client/src/App.jsx), [server/src/index.js](../server/src/index.js).

### Backend

**5. How does a tutor register?**  
The client posts name, email, and password to the auth router. The server validates them, hashes the password, creates a user, and returns a token. Evidence: [client/src/AuthPage.jsx](../client/src/AuthPage.jsx), [server/src/routes/auth.js](../server/src/routes/auth.js).

**6. What does `requireAuth` do?**  
It reads a bearer token, verifies its signature and expiry, then sets `request.auth.userId`. It rejects invalid tokens with `401`. Evidence: [server/src/middleware/requireAuth.js](../server/src/middleware/requireAuth.js).

**7. How is student input checked?**  
The server checks trimmed names, class, numeric monthly fee, and phone format. The same validator is used for create and update. Evidence: [server/src/validation/student.js](../server/src/validation/student.js), [server/src/routes/students.js](../server/src/routes/students.js).

**8. Does deleting a student delete payments too?**  
No; the student route deletes only the student document. Related attendance and payment cleanup is not implemented. Evidence: [server/src/routes/students.js](../server/src/routes/students.js).

### Frontend

**9. How are app pages selected?**  
`App.jsx` reads the URL path and renders Students, Attendance, Payments, or Due. Unknown app paths redirect. Evidence: [client/src/App.jsx](../client/src/App.jsx).

**10. Where does student management live?**  
The Students page and its `StudentForm` and `StudentList` components are inside `App.jsx`. Other product pages have separate components. Evidence: [client/src/App.jsx](../client/src/App.jsx).

**11. How does the browser send the token?**  
The shared `apiRequest` helper reads the token and adds a Bearer authorization header. A `401` clears the token and dispatches an event. Evidence: [client/src/api/request.js](../client/src/api/request.js).

**12. Is the landing hero connected to real student records?**  
No; its board uses fixed sample tile data and local UI state. The demo button, when enabled, calls the normal login endpoint. Evidence: [TallyHero.jsx](../client/src/components/landing/TallyHero.jsx), [client/src/App.jsx](../client/src/App.jsx).

### Database

**13. What are the Mongoose models?**  
The app has User, Student, Attendance, and Payment models. Each uses timestamps. Evidence: [server/src/models/](../server/src/models/).

**14. Why is attendance unique by student and date?**  
The index prevents duplicate daily records for a student. The route uses upsert so a second mark updates that day's record. Evidence: [server/src/models/Attendance.js](../server/src/models/Attendance.js), [server/src/routes/attendance.js](../server/src/routes/attendance.js).

**15. How are records linked?**  
Attendance and payments store ObjectId references to a student and tutor. Students also store their owning tutor ID. Evidence: [server/src/models/](../server/src/models/).

**16. Does the code require MongoDB Atlas?**  
No; it connects using `MONGODB_URI`, which can point to MongoDB. The README recommends Atlas as the host. Evidence: [server/src/db.js](../server/src/db.js), [README.md](../README.md).

### Security

**17. Are passwords stored as plain text?**  
No; registration hashes passwords with bcrypt, and login compares the submitted password with the hash. The model hides the hash from normal queries. Evidence: [server/src/routes/auth.js](../server/src/routes/auth.js), [server/src/models/User.js](../server/src/models/User.js).

**18. How long do JWTs last?**  
The code sets an eight-hour expiry and verifies the HS256 algorithm. There is no refresh or server-side revocation route. Evidence: [server/src/routes/auth.js](../server/src/routes/auth.js), [server/src/middleware/requireAuth.js](../server/src/middleware/requireAuth.js).

**19. How are tutors kept from seeing each other's data?**  
Resource queries include the authenticated tutor ID. Foreign student/payment IDs do not match and return `404`. Evidence: [server/src/routes/students.js](../server/src/routes/students.js), [server/src/routes/payments.js](../server/src/routes/payments.js).

**20. Are the demo credentials private?**  
The optional demo credential variables are read by client code and can be included in the Vite build. Do not put a private or valuable password there. Evidence: [client/src/App.jsx](../client/src/App.jsx).

### Testing

**21. How do I run server tests?**  
Run `npm test` from `server/`; it invokes Node's built-in test runner. The last run for this guide passed 47 tests. Evidence: [server/package.json](../server/package.json).

**22. Do route tests need MongoDB?**  
The route tests inject fake model methods and start local Express servers. They do not connect to a real database. Evidence: [server/test/](../server/test/).

**23. Is the due formula tested?**  
Yes; tests cover unpaid, partial, fully paid, overpaid, zero-fee, no-payment, and no-student cases. Evidence: [server/test/monthly-due.test.js](../server/test/monthly-due.test.js).

**24. Are there client tests?**  
No client test script or client test files are tracked. The client has build, lint, and formatting scripts. Evidence: [client/package.json](../client/package.json).

### AI usage

**25. What rules guide AI work?**  
The previously read `Agents.md` says to show a short plan and get approval before coding. It also says to avoid secrets and real student data. Evidence: `git show HEAD:Agents.md` (the file is currently deleted).

**26. Are there saved prompts?**  
Yes; one prompt covers database setup and another covers student server routes. Both ask for approval before code. Evidence: [prompts/prompts/](../prompts/prompts/).

**27. What did AI miss, according to the dev log?**  
The previously read `DEVLOG.md` records an Atlas connection-string setup problem and missing server routes behind an existing client page. It says the routes and model were then added and tested by hand. Evidence: `git show HEAD:DEVLOG.md` (the file is currently deleted).

**28. Are AI team roles defined in the repo?**  
No formal multi-agent team role list was found. The previously read project rules, saved prompts, and design reference provide guidance instead. Evidence: `git show HEAD:Agents.md` (currently deleted), [prompts/prompts/](../prompts/prompts/), [skill/taste.md](../skill/taste.md).

### Deployment

**29. How do I run the app locally?**  
Run the API from `server/` and the Vite client from `client/` in separate terminals. Vite forwards `/api` to localhost port 5000. Evidence: [README.md](../README.md), [client/vite.config.js](../client/vite.config.js).

**30. Which environment-variable names does the code use?**  
The server reads `MONGODB_URI`, `JWT_SECRET`, and `PORT`; the client reads three `VITE_DEMO_...` variables. Their values were not opened for this guide. Evidence: [server/src/index.js](../server/src/index.js), [server/src/db.js](../server/src/db.js), [client/src/App.jsx](../client/src/App.jsx).

**31. Is production deployment configured?**  
No; the code has a client build and a server start script, but no hosting or reverse-proxy configuration. `DEPLOY.md` is referenced elsewhere but is absent from the tracked files. Evidence: [client/package.json](../client/package.json), [server/package.json](../server/package.json).

**32. What does hosting cost?**  
The previously read `PLAN.md` estimates US$0–25 per month as an assumption. Check current provider prices and limits before relying on it. Evidence: `git show HEAD:PLAN.md` (the file is currently deleted).

### Business

**33. Who is the intended user?**  
The product is for private tutors who track students, lessons, and fees. The tutor is the paying customer in the previously read plan. Evidence: [README.md](../README.md), `git show HEAD:PLAN.md` (currently deleted).

**34. What is the main workflow?**  
Add students, mark attendance with a lesson note, record payments, then view monthly dues. These were the small build targets in the previously read plan. Evidence: `git show HEAD:PLAN.md` (the file is currently deleted).

**35. Does the app collect payments online?**  
No; it records payment amounts and dates but has no payment processor. The tutor enters the payment record. Evidence: [client/src/PaymentsPage.jsx](../client/src/PaymentsPage.jsx), [server/src/routes/payments.js](../server/src/routes/payments.js).

**36. Is the BDT 300 price validated?**  
No; the previously read plan labels it as a price assumption to test with tutors. There is no subscription or billing code. Evidence: `git show HEAD:PLAN.md` (the file is currently deleted).

### Teamwork and process

**37. What is the intended coding workflow?**  
Show a plan, get approval, build one piece, run it, test it, and commit. The previously read project rules also ask for small conventional commits. Evidence: `git show HEAD:Agents.md` (the file is currently deleted).

**38. What commit prefixes are suggested?**  
The previously read rules list `feat:`, `fix:`, `docs:`, `test:`, and `refactor:`. The recent history uses short feature and polish messages. Evidence: `git show HEAD:Agents.md` (currently deleted), repository git history.

**39. How was the backend work checked?**  
The repo has route tests and pure calculation tests, and the previously read dev log also records hand testing. This documentation task ran the server suite and saw 47 passing tests. Evidence: [server/test/](../server/test/), `git show HEAD:DEVLOG.md` (currently deleted).

**40. What should the team do before launch?**  
Add client tests, settle record-deletion policy, protect demo access, and define production hosting. Validate the product and pricing assumptions described in the previously read plan with tutors. Evidence: `git show HEAD:PLAN.md` (currently deleted), [server/src/seed.js](../server/src/seed.js).

## 17. How AI was used

The previously read project rules say AI drafts code one task at a time, while
the owner reviews, runs, and checks it. `Agents.md` requires an approval-first
workflow, no secrets in source, and synthetic demo data only. It also gives
small-function, validation, ESLint, Prettier, and commit-prefix rules.

Two saved prompts are present: a database-connection task and a student-server
task. They also require a short plan and approval. The repository does not
define a formal AI team or named agent roles. `skill/taste.md` is an additional
design guidance document, not part of the running app.

The previously read `DEVLOG.md` records two misses: an Atlas connection string
had a setup issue, and the client Students page existed before its server
routes were built. It says the connection setup was corrected and the
model/routes were added and hand-tested. No further AI failure is claimed here.

Checks visible in the repo include backend tests, ESLint, and Prettier.
For this guide, the backend suite was run and passed 47/47. The route tests
mostly use mocked models, so a real MongoDB integration check is still needed
before deployment.

## 18. Code walk-through map

Use these ten files for a short live tour. Each talk track is about 20 seconds.

1. [client/src/main.jsx](../client/src/main.jsx) — “This is the browser entry.
   It mounts React and enables browser URL navigation.”
2. [client/src/App.jsx](../client/src/App.jsx) — “This chooses pages, checks
   the signed-in user, and contains student create/edit/delete UI.”
3. [client/src/api/request.js](../client/src/api/request.js) — “Every API
   module uses this helper for JSON, bearer tokens, errors, and 401 handling.”
4. [client/src/AttendancePage.jsx](../client/src/AttendancePage.jsx) — “This
   is the daily workflow: calendar, marking, lesson notes, and recent lessons.”
5. [server/src/index.js](../server/src/index.js) — “This starts Express,
   checks configuration, installs middleware, and mounts the routers.”
6. [server/src/middleware/requireAuth.js](../server/src/middleware/requireAuth.js) —
   “Protected routes get a tutor ID only after the bearer JWT is verified.”
7. [server/src/models/Attendance.js](../server/src/models/Attendance.js) —
   “This schema stores attendance and enforces one record per student per day.”
8. [server/src/routes/auth.js](../server/src/routes/auth.js) — “Registration
   hashes passwords; login verifies them and returns a short-lived JWT.”
9. [server/src/routes/due.js](../server/src/routes/due.js) — “This endpoint
   fetches the tutor's students and selected-month payments.”
10. [server/src/services/monthlyDue.js](../server/src/services/monthlyDue.js) —
    “This pure function calculates each balance and status using integer cents.”

## Weak or risky areas to be ready to discuss

- `VITE_DEMO_PASSWORD` is read by browser code. A Vite-prefixed value is not a
  server secret.
- Student deletion leaves attendance and payment documents. Orphan payments
  remain visible in payment history but are not included in due totals.
- Historical due uses the current student fee because there is no fee history.
- Payment date and payment month are checked separately and can disagree.
- The app has no client automated tests and no live-Mongo integration tests.
- `sessionStorage` protects the token from being sent automatically like a
  cookie, but does not protect it from JavaScript running after an XSS issue.
- There is no production deployment configuration or explicit CORS setup.
- Demo seed credentials are fixed in source. Keep that account limited to
  synthetic data and do not expose it as a production tutor account.
- The package lists three Fluent UI dependencies that are not imported from
  `client/src`.
- The README refers to `DEPLOY.md` and a `docs/` folder, but neither existed
  before this architecture guide was added.
