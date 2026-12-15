// Estos tipos describen lo que devuelve tu backend de Nest.
// Si cambiás el `select` o el `include` del service, cambialos acá también.
import { z } from "zod";

/** Un item de GET /quizzes (el findAll del service, con el _count). */
export type QuizListItem = {
  id: number;
  title: string;
  _count: { questions: number };
};

export type AnswerType = "boolean" | "shortText" | "checkbox";

/** Una opción de una pregunta. */
export type Option = {
  id: number;
  text: string;
  isCorrect: boolean;
  order: number;
};

/** Una pregunta con sus opciones, como vienen del include de findOne. */
export type Question = {
  id: number;
  question: string;
  answerType: AnswerType;
  correctText: string | null;
  order: number;
  options: Option[];
};

/** Lo que devuelve GET /quizzes/:id (el findOne del service). */
export type Quiz = {
  id: number;
  title: string;
  questions: Question[];
};


// type OptionInput = {
//     text: string,
//     isCorrect: boolean
// }


// type QuestionInput = {
//     question: string,
//     answerType: AnswerType,
//     correctText?: string | null,
//     options : OptionInput[]
// }


// export type CreateQuizInput = {
//     title: string,
//     questions: QuestionInput[]
// }




const optionSchema = z.object({
  text: z.string().min(1, "La opcion no puede estar vacia"),
  isCorrect: z.boolean()
});

const questionSchema = z.object({
    question: z.string().min(1, "Escribí la pregunta"),
    answerType: z.enum(['boolean', 'checkbox', 'shortText']),
    correctText: z.string().nullish(),
    options : z.array(optionSchema)
}).superRefine((question, ctx) => {
  const correctas = question.options.reduce((acc, o) => o.isCorrect ? acc + 1 : acc, 0);
  
  switch(question.answerType) {
    case 'boolean' : {
      if(question.options.length !== 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'Verdadero o falso tiene que tener exactamente 2 opciones',
          path: ['options']
        });
      }

      if(correctas !== 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Marcá una sola opción como correcta',
          path: ['options']
        });
      }

      if(question.correctText && question.correctText.length > 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Verdadero o falso no lleva una respuesta escrita',
          path: ['correctText']
        });
      }
    }
    break;
    case 'shortText' : {
      if(question.options.length > 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Una respuesta corta no lleva opciones',
          path: ['options']
        });
      }

      if(question.correctText == null || question.correctText.trim().length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Escribí la respuesta correcta',
          path: ['correctText']
        });
      }
    }
    break;
    case 'checkbox' : {
      if(question.options.length <= 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Opción múltiple necesita al menos 2 opciones',
          path: ['options']
        });
      }

      if(correctas < 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Marcá al menos una opción como correcta',
          path: ['options']
        });
      }

      if(question.correctText && question.correctText.length > 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Opción múltiple no lleva una respuesta escrita',
          path: ['correctText']
        });
      }
    }
    break;
  }
});

export const createQuizSchema = z.object({
  title: z.string().min(1, 'Debe tener un titulo'),
  questions: z.array(questionSchema).min(1, 'Agregá al menos una pregunta')
});

export type CreateQuizInput = z.infer<typeof createQuizSchema>;