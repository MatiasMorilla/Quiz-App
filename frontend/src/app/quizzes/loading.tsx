// Esqueleto del listado. Next lo muestra mientras el Server Component
// espera los datos. No lleva contenedor propio: el <main> del layout
// ya centra y limita el ancho, y si lo repitiéramos acá el contenido
// real saltaría al reemplazarlo.
export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="mb-10 h-9 w-48 rounded bg-neutral-200 dark:bg-neutral-800" />

      <div className="flex flex-col gap-3">
        <div className="h-24 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-24 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-24 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}
