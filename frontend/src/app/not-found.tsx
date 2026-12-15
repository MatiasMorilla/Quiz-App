// Pantalla que Next dibuja cuando una página llama a notFound().
// No es Client Component: no necesita interactividad.

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">No encontrado</h1>

      <p className="text-sm text-neutral-500">
        El quiz que buscás no existe o lo borraron.
      </p>

      <Link
        href="/quizzes"
        className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        Ver todos los quizzes
      </Link>
    </div>
  );
}
