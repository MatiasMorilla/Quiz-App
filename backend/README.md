# Quiz Builder — backend

REST API built with NestJS and Prisma on PostgreSQL. It serves the quizzes that the app in `../frontend` consumes.

Setup instructions, environment variables and the endpoint list live in the [root README](../README.md).

## Scripts

```bash
npm run start:dev     # server with watch mode, on port 3000
npm run lint          # oxlint
npm run format        # prettier --write
npm run test          # unit tests with vitest
npm run test:e2e      # end to end tests
```

## Layout

```
prisma/schema.prisma   Quiz, Question and Option models
src/quizzes/           controller, service and DTOs
src/main.ts            global ValidationPipe and CORS
```
