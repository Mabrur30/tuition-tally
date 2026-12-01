Context: TuitionTally. Stack: Node, Express, MongoDB with Mongoose. Follow AGENTS.md.
Task: Set up the database connection only. Do not build any models or routes yet.

Create server/src/db.js that connects with mongoose using MONGODB_URI from .env.
Create a minimal server/src/index.js that loads dotenv, connects, and starts Express on PORT.
Add a GET /health route that returns { ok: true, db: "connected" } when the connection is ready.
If MONGODB_URI is missing or the connection fails, print a clear error without showing the URI, and exit.
Rules: do not read, print, or copy the value of .env. Keep it small. Run ESLint and Prettier.
Done when: npm run dev prints "Database connected", and opening http://localhost:5000/health shows ok.
First give a short plan and wait for my approval before writing code.
