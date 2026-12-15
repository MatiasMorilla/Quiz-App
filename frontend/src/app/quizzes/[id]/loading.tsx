// Esqueleto del detalle: un título y las tarjetas de las preguntas.
export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="h-5 w-40 rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="mt-6 mb-10 h-9 w-64 rounded bg-neutral-200 dark:bg-neutral-800" />

      <div className="flex flex-col gap-4">
        <div className="h-40 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-40 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}
