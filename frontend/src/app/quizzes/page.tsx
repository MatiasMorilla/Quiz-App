import Link from "next/link";
import { QuizCard } from "@/components/QuizCard";
import type { QuizListItem } from "@/types/quiz";
import { getAllQuizzes } from "@/services/quizzes";


export default async function QuizzesPage() {
  const quizzes: QuizListItem[] = await getAllQuizzes();

  return (
      <>
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Quizzes</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {quizzes.length} disponibles
            </p>
          </div>

          <Link
            href="/create"
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Crear quiz
          </Link>
        </header>

        <ul className="flex flex-col gap-3">
          {quizzes.map((quiz) => (
            <li key={quiz.id}>
              <QuizCard quiz={quiz} />
            </li>
          ))}
        </ul>
    </>
  );
}
