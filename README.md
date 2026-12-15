# Quiz Builder

*Leer en [español](README.es.md).*

An app for creating and browsing quizzes. The backend is a REST API built with NestJS and Prisma on PostgreSQL; the frontend is a Next.js app using the App Router.

Questions come in three types: true or false, multiple choice (which can have several correct answers) and short text. The detail screen is read-only: it shows how a quiz is put together, it is not for answering it.

## Requirements

- Node.js 20 or newer
- A PostgreSQL database

## Getting started

These are two separate applications, each with its own `package.json`. Both need to be running.

### 1. Database

If you do not have a database handy, this creates a free hosted one and prints the connection string:

```bash
npx create-db
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and paste your connection string into `DATABASE_URL`. Then create the tables and start the server:

```bash
npx prisma migrate dev
npm run start:dev
```

It listens on `http://localhost:3000`.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

It runs on `http://localhost:3001`.

The port is not arbitrary: the backend already uses 3000, so the `dev` script starts Next with `-p 3001`. That same value is in the backend's `enableCors` call (`backend/src/main.ts`), so if you change one, change the other or the browser will block the requests.

## Creating a quiz

Open `http://localhost:3001`, which redirects to the list, and click **Crear quiz**. Give it a title, add questions with the button at the bottom and pick a type for each one.

The form validates with Zod before sending anything, with one set of rules per type:

| Type | Options | Written answer |
|---|---|---|
| True or false | exactly 2, one correct | not allowed |
| Multiple choice | 2 or more, at least one correct | not allowed |
| Short text | none | required |

You can also create one straight against the API:

```bash
curl -X POST http://localhost:3000/quizzes \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Capitals",
    "questions": [
      {
        "question": "The capital of Peru is Lima",
        "answerType": "boolean",
        "options": [
          { "text": "True", "isCorrect": true },
          { "text": "False", "isCorrect": false }
        ]
      }
    ]
  }'
```

## API

| Method | Route | What it does |
|---|---|---|
| GET | `/quizzes` | Lists quizzes with the number of questions in each |
| GET | `/quizzes/:id` | Returns one quiz with its questions and options |
| POST | `/quizzes` | Creates a full quiz |
| DELETE | `/quizzes/:id` | Deletes a quiz and, by cascade, its questions and options |

Input validation is a global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, so any field that is not in the DTO fails the request with a 400.

## Scripts

### Backend

```bash
npm run start:dev     # server with watch mode
npm run lint          # oxlint
npm run format        # prettier --write
npm run test          # unit tests with vitest
npm run test:e2e      # end to end tests
```

### Frontend

```bash
npm run dev           # dev server on port 3001
npm run build         # production build
npm run lint          # eslint
npm run format        # prettier --write
npm run format:check  # fails if anything is unformatted, for CI
```

One note about the backend linter: it uses **oxlint**, not ESLint. That is not a choice of mine, it is what the NestJS 12 template ships with by default. It does the same job and is considerably faster. Prettier is the same in both apps, with the same configuration (`singleQuote` and `trailingComma: "all"`).

## Layout

```
backend/
  prisma/schema.prisma        Quiz, Question and Option models
  src/quizzes/                controller, service and DTOs
  src/main.ts                 global ValidationPipe and CORS
frontend/
  src/app/                    App Router routes
  src/components/             client components
  src/services/quizzes.ts     API calls
  src/types/quiz.ts           backend types and Zod schemas
```

## Decisions worth mentioning

**The list and the detail screens render on the server.** They are Server Components calling the API directly, with no `useEffect` and no loading state. Each route's `loading.tsx` handles the skeleton while the data arrives.

**The create form uses React Hook Form with uncontrolled inputs.** A quiz with several questions, each with its own options, is a nested dynamic form; with one piece of state per input, every keystroke would re-render the whole tree.

**Validation is written once per side.** On the frontend, a Zod schema that the TypeScript type is derived from with `z.infer`, so a type and a validation rule cannot drift apart. On the backend, `class-validator` decorators on the DTO.

**A quiz that does not exist is not an error.** `getQuiz` returns `null` when the API answers 404, and the screen calls `notFound()`. Any other failure is thrown and caught by `error.tsx`, which shows a generic screen: in production Next strips the error message and leaves only a `digest`, so the screen does not depend on that text.
