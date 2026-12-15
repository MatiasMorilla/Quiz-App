import { getQuiz } from '@/services/quizzes';
import type { AnswerType } from '@/types/quiz';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type PageProps = {
  params: Promise<{ id: string }>;
};

const tipoLabel: Record<AnswerType, string> = {
  boolean: 'Verdadero o falso',
  shortText: 'Respuesta corta',
  checkbox: 'Opción múltiple',
};

export default async function QuizPage({ params }: PageProps) {
  const { id } = await params;

  const quizId = Number(id);

  if (!Number.isInteger(quizId)) notFound();
  const quiz = await getQuiz(quizId);
  if (!quiz) notFound();

  const cantidad = quiz.questions.length;

  return (
    <>
      <Link
        href="/quizzes"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
      >
        <span aria-hidden>&larr;</span>
        Volver a los quizzes
      </Link>

      <header className="mb-10 mt-6">
        <h1 className="text-3xl font-semibold tracking-tight">{quiz.title}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {cantidad} {cantidad === 1 ? 'pregunta' : 'preguntas'}
        </p>
      </header>

      <ol className="flex flex-col gap-4">
        {quiz.questions.map((q, index) => (
          <li
            key={q.id}
            className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                Pregunta {index + 1}
              </span>
              <span className="rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs text-neutral-500 dark:border-neutral-700">
                {tipoLabel[q.answerType]}
              </span>
            </div>

            <p className="mt-3 font-medium">{q.question}</p>

            {q.answerType === 'shortText' ? (
              <div className="mt-4 rounded-lg bg-neutral-50 px-4 py-3 dark:bg-neutral-900/50">
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                  Respuesta
                </span>
                <p className="mt-1 text-sm">{q.correctText}</p>
              </div>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {q.options.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-start gap-2.5 rounded-lg bg-neutral-50 px-4 py-2.5 text-sm dark:bg-neutral-900/50"
                  >
                    <span
                      aria-hidden
                      className={
                        o.isCorrect
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-neutral-300 dark:text-neutral-600'
                      }
                    >
                      {o.isCorrect ? '\u2713' : '\u25cb'}
                    </span>
                    <span
                      className={
                        o.isCorrect
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }
                    >
                      {o.text}
                      {o.isCorrect && (
                        <span className="sr-only"> (correcta)</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
