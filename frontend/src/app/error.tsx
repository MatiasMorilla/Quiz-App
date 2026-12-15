'use client';

// Borde de error del App Router. Atrapa lo que lance cualquier página que
// cuelgue de app/, incluido lo que pase en el servidor.
//
// Tiene que ser Client Component: recibe `reset`, que se ejecuta en el navegador.
//
// Ojo con `error.message`: en producción Next lo reemplaza por un texto
// genérico y te deja solo el `digest`, que es el hash con el que encontrás
// el error real en los logs del servidor. Por eso el texto de esta pantalla
// es fijo y no sale del error.

import { useEffect } from "react";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Algo salió mal</h1>

      <p className="text-sm text-neutral-500">
        No pudimos cargar esta pantalla. Puede ser un problema momentáneo del
        servidor.
      </p>

      <button
        onClick={reset}
        className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        Reintentar
      </button>

      {error.digest && (
        <p className="text-xs text-neutral-400">
          Código de referencia: {error.digest}
        </p>
      )}
    </div>
  );
}
