# Quiz Builder — frontend

Next.js app using the App Router. It consumes the API served by `../backend`, which has to be running.

Setup instructions and environment variables live in the [root README](../README.md).

## Scripts

```bash
npm run dev           # dev server on port 3001
npm run build         # production build
npm run lint          # eslint
npm run format        # prettier --write
npm run format:check  # fails if anything is unformatted, for CI
```

## Layout

```
src/app/                 App Router routes
src/components/          client components
src/services/quizzes.ts  API calls
src/types/quiz.ts        backend types and Zod schemas
```
