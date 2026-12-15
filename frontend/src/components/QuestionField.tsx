'use client';

import { CreateQuizInput } from "@/types/quiz";
import { Control, useFieldArray, UseFormRegister, UseFormSetValue, useFormState, useWatch } from "react-hook-form";
import { FieldError } from "./FieldError";

type Props = {
  control: Control<CreateQuizInput>;
  index: number;
  register: UseFormRegister<CreateQuizInput>;
  setValue: UseFormSetValue<CreateQuizInput>
};

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-300";

const labelClass = "text-xs font-medium uppercase tracking-wide text-neutral-400";

export function QuestionField({ control, index, register, setValue}: Props) {
    const {fields, append, remove} = useFieldArray({
        control, name: `questions.${index}.options`
    });
    const { errors } = useFormState({ control, name: `questions.${index}`});
    const answerType = useWatch({control, name: `questions.${index}.answerType`})
    const { onChange, ...rest } = register(`questions.${index}.answerType`);

    const addOptionHandler = () => {
        append({text: '', isCorrect: false});
    }

    const correctTextErrorId = `questions-${index}-correctText-error`;
    const optionsErrorId = `questions-${index}-options-error`;

  return (
    <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`answerType-${index}`} className={labelClass}>
            Tipo de respuesta
          </label>
          <select
            id={`answerType-${index}`}
            className={`${inputClass} max-w-xs`}
            {...rest}
            onChange={(e) => {
                onChange(e);  
                if (e.target.value === 'shortText') {
                   remove() 
                } else {
                  setValue(`questions.${index}.correctText`, null); 
                }
            }}  
          >
            <option value="boolean">Verdadero o falso</option>
            <option value="shortText">Respuesta corta</option>
            <option value="checkbox">Opción múltiple</option>
          </select>
        </div>

        {
            answerType === 'shortText' ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`correctText-${index}`} className={labelClass}>
                    Respuesta correcta
                  </label>
                  <input
                    id={`correctText-${index}`}
                    aria-invalid={!!errors.questions?.[index]?.correctText}
                    aria-describedby={correctTextErrorId}
                    type="text"
                    placeholder="Lima"
                    className={inputClass}
                    {...register(`questions.${index}.correctText`)}
                  />
                  <FieldError id={correctTextErrorId} message={errors.questions?.[index]?.correctText?.message}/>
                </div>
            ): (
                <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-4 dark:bg-neutral-900/50">
                    <div className="flex items-center justify-between gap-4">
                      <span className={labelClass}>Opciones</span>
                      <span className="text-xs text-neutral-400">
                        Marcá las correctas
                      </span>
                    </div>

                    {fields.length === 0 && (
                      <p className="py-2 text-center text-xs text-neutral-500">
                        Sin opciones todavía.
                      </p>
                    )}

                    {
                        fields.map((f, i) => {
                          const textErrorId = `questions-${index}-options-${i}-text-error`;

                          return (
                            <div key={f.id} className="flex flex-col gap-1.5">
                              <div className="flex items-center gap-3">
                                <input
                                  aria-invalid={!!errors.questions?.[index]?.options?.[i]?.text}
                                  aria-describedby={textErrorId}
                                  type="text"
                                  placeholder={`Opción ${i + 1}`}
                                  className={inputClass}
                                  {...register(`questions.${index}.options.${i}.text`)}
                                />

                                <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                                  <input
                                    aria-invalid={!!errors.questions?.[index]?.options?.[i]?.isCorrect}
                                    aria-describedby={optionsErrorId}
                                    type="checkbox"
                                    className="size-4 accent-neutral-900 dark:accent-neutral-100"
                                    {...register(`questions.${index}.options.${i}.isCorrect`)}
                                  />
                                  Correcta
                                </label>
                                <button
                                  type="button"
                                  onClick={() => remove(i)}
                                  aria-label={`Eliminar opción ${i + 1}`}
                                  className="shrink-0 px-1 text-sm text-neutral-400 transition-colors hover:text-red-600 dark:hover:text-red-400"
                                >
                                  &times;
                                </button>
                              </div>

                              <FieldError id={textErrorId} message={errors.questions?.[index]?.options?.[i]?.text?.message}/>
                            </div>
                          );
                      })
                    }

                    <FieldError id={optionsErrorId} message={errors.questions?.[index]?.options?.message}/>
                    <button
                      type="button"
                      onClick={addOptionHandler}
                      className="self-start rounded-lg border border-dashed border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-neutral-500 dark:hover:text-neutral-100"
                    >
                        Agregar opción
                    </button>
                </div>
            )
        }
    </div>
  );
}
