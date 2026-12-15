'use client';

import { FieldError } from '@/components/FieldError';
import { QuestionField } from '@/components/QuestionField';
import { createQuiz } from '@/services/quizzes';
import { CreateQuizInput, createQuizSchema } from '@/types/quiz';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';

export default function CreatePage() {
  const {
    register,
    handleSubmit,
    control,
    formState,
    setValue,
    setError,
    reset,
  } = useForm<CreateQuizInput>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: { title: '', questions: [] },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'questions',
  });

  const router = useRouter();

  const onSubmit = handleSubmit(async (data: CreateQuizInput) => {
    console.log(data);
    try {
      await createQuiz(data);
      reset();
      router.push('/quizzes');
    } catch (error) {
      if (error instanceof Error) {
        setError('root', { message: error.message });
      }
    }
  });

  const addQuestionHandler = () => {
    append({
      question: '',
      answerType: 'boolean',
      correctText: null,
      options: [],
    });
  };

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Crear quiz</h1>

      <form onSubmit={onSubmit} className="mt-10 flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="title"
            className="text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            Título del quiz
          </label>
          <input
            id="title"
            aria-invalid={!!formState.errors.title}
            aria-describedby="title-error"
            placeholder="Capitales de Sudamérica"
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-300"
            {...register('title')}
          />
          <FieldError
            id="title-error"
            message={formState.errors.title?.message}
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Preguntas
            </h2>
            <span className="text-xs text-neutral-500">
              {fields.length} {fields.length === 1 ? 'pregunta' : 'preguntas'}
            </span>
          </div>

          {fields.length === 0 && (
            <p className="rounded-xl border border-dashed border-neutral-300 px-5 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
              Todavía no agregaste ninguna pregunta.
            </p>
          )}

          <FieldError
            id="questions-error"
            message={formState.errors.questions?.message}
          />

          {fields.map((f, index) => {
            const questionErrorId = `question-${f.id}-error`;

            return (
              <div
                key={f.id}
                className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                    Pregunta {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="text-sm text-neutral-500 transition-colors hover:text-red-600 dark:hover:text-red-400"
                  >
                    Quitar
                  </button>
                </div>

                <input
                  id={`question-${f.id}`}
                  aria-invalid={!!formState.errors.questions?.[index]?.question}
                  aria-describedby={questionErrorId}
                  placeholder="¿Cuál es la capital de Perú?"
                  className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-300"
                  {...register(`questions.${index}.question`)}
                />
                <FieldError
                  id={questionErrorId}
                  message={
                    formState.errors.questions?.[index]?.question?.message
                  }
                />

                <QuestionField
                  control={control}
                  index={index}
                  register={register}
                  setValue={setValue}
                />
              </div>
            );
          })}

          <button
            type="button"
            onClick={addQuestionHandler}
            className="rounded-lg border border-dashed border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-600 transition-colors hover:border-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-neutral-500 dark:hover:text-neutral-100"
          >
            Agregar pregunta
          </button>
        </div>

        <div className="flex flex-col gap-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
          <FieldError
            id={'form-error'}
            message={formState.errors.root?.message}
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              disabled={formState.isSubmitting}
            >
              {!formState.isSubmitting ? 'Crear' : 'Creando'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
