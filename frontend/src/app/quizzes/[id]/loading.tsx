// app/quizzes/loading.tsx
export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <div className="h-7 w-48 animate-pulse rounded bg-gray-200" />
      <div className="h-24 w-full animate-pulse rounded-lg bg-gray-200" />
      <div className="h-24 w-full animate-pulse rounded-lg bg-gray-200" />
      <div className="h-24 w-full animate-pulse rounded-lg bg-gray-200" />
    </div>
  );
}
