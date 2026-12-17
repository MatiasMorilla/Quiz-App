'use client';

import Link from 'next/link';
import type { QuizListItem } from '@/types/quiz';
import { deleteQuiz } from '@/services/quizzes';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type QuizCardProps = {
  quiz: QuizListItem;
};

export function QuizCard({ quiz }: QuizCardProps) {
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState('');
  const cantidad = quiz._count.questions;
  const router = useRouter();

  const handleOnClickButton = async () => {
    try {
      setError('');
      setEliminando(true);
      await deleteQuiz(quiz.id);
      router.refresh();
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="group relative rounded-xl border border-neutral-200 p-5 transition-colors hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h2 className="truncate font-medium">
            <Link
              href={`/quizzes/${quiz.id}`}
              className="transition-colors after:absolute after:inset-0 hover:text-neutral-500 dark:hover:text-neutral-400"
            >
              {quiz.title}
            </Link>
          </h2>
          <p className="mt-0.5 text-sm text-neutral-500">
            {cantidad} {cantidad === 1 ? 'pregunta' : 'preguntas'}
          </p>
        </div>

        <div className="flex items-center gap-6">
          <button
            onClick={handleOnClickButton}
            disabled={eliminando}
            className="relative z-10 text-sm text-neutral-500 transition-colors hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:text-red-400"
          >
            {eliminando ? 'Eliminando' : 'Eliminar'}
          </button>
          <span
            aria-hidden
            className="shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5"
          >
            &rarr;
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
