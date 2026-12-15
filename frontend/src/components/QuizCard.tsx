'use client';

import Link from "next/link";
import type { QuizListItem } from "@/types/quiz";
import { deleteQuiz } from "@/services/quizzes";
import { useRouter } from "next/navigation";
import { useState } from "react";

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
  }

  return (
    <div
      className="group flex items-center justify-between gap-4 rounded-xl border border-neutral-200 p-5 transition-colors hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600"
    >
      {
        error && <p>{error}</p>
      }
      <div className="min-w-0">
        <h2 className="truncate font-medium">{quiz.title}</h2>
        <p className="mt-0.5 text-sm text-neutral-500">
          {cantidad} {cantidad === 1 ? "pregunta" : "preguntas"}
        </p>
      </div>


      <div className="flex items-center justify-between gap-6">
        <button onClick={handleOnClickButton} disabled={eliminando}>
          Eliminar
        </button>
        <Link
          href={`/quizzes/${quiz.id}`}
          aria-hidden
          className="shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5"
        >
          &rarr;
        </Link>
      </div>
    </div>
  );
}
