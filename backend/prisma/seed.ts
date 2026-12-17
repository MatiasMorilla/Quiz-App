import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_URL');

const prisma = new PrismaClient({ adapter: new PrismaPg(url) });

type OpcionSeed = {
  text: string;
  isCorrect: boolean;
};

type PreguntaSeed = {
  question: string;
  answerType: 'boolean' | 'shortText' | 'checkbox';
  correctText?: string;
  options?: OpcionSeed[];
};

type QuizSeed = {
  title: string;
  questions: PreguntaSeed[];
};

// Las reglas que respeta este archivo son las mismas que valida la API en
// QuizzesService.validateQuizz, porque el seed escribe directo contra la base
// y se saltea esa validacion:
//   boolean   -> exactamente 2 opciones, exactamente 1 correcta, sin correctText
//   shortText -> sin opciones, con correctText
//   checkbox  -> 2 opciones o mas, 1 correcta o mas, sin correctText
const quizzes: QuizSeed[] = [
  {
    title: 'Geografía mundial',
    questions: [
      {
        question: 'El río Nilo desemboca en el mar Mediterráneo.',
        answerType: 'boolean',
        options: [
          { text: 'Verdadero', isCorrect: true },
          { text: 'Falso', isCorrect: false },
        ],
      },
      {
        question: '¿Cuál es la capital de Australia?',
        answerType: 'shortText',
        correctText: 'Canberra',
      },
      {
        question: '¿Cuáles de estos países limitan con Argentina?',
        answerType: 'checkbox',
        options: [
          { text: 'Chile', isCorrect: true },
          { text: 'Bolivia', isCorrect: true },
          { text: 'Perú', isCorrect: false },
          { text: 'Brasil', isCorrect: true },
          { text: 'Ecuador', isCorrect: false },
        ],
      },
      {
        question: 'El monte Everest está en la cordillera de los Andes.',
        answerType: 'boolean',
        options: [
          { text: 'Verdadero', isCorrect: false },
          { text: 'Falso', isCorrect: true },
        ],
      },
    ],
  },
  {
    title: 'Historia del cine',
    questions: [
      {
        question: '¿Quién dirigió Pulp Fiction?',
        answerType: 'shortText',
        correctText: 'Quentin Tarantino',
      },
      {
        question: '¿Cuáles de estas películas ganaron el Óscar a mejor película?',
        answerType: 'checkbox',
        options: [
          { text: 'El padrino', isCorrect: true },
          { text: 'Pulp Fiction', isCorrect: false },
          { text: 'Titanic', isCorrect: true },
          { text: 'El club de la pelea', isCorrect: false },
          { text: 'Parásitos', isCorrect: true },
        ],
      },
      {
        question: 'Titanic ganó once premios Óscar.',
        answerType: 'boolean',
        options: [
          { text: 'Verdadero', isCorrect: true },
          { text: 'Falso', isCorrect: false },
        ],
      },
      {
        question: '¿En qué año se estrenó la primera película de Star Wars?',
        answerType: 'shortText',
        correctText: '1977',
      },
    ],
  },
  {
    title: 'Fundamentos de programación',
    questions: [
      {
        question: 'En JavaScript, null y undefined son el mismo valor.',
        answerType: 'boolean',
        options: [
          { text: 'Verdadero', isCorrect: false },
          { text: 'Falso', isCorrect: true },
        ],
      },
      {
        question: '¿Cuáles de estos lenguajes tienen tipado estático?',
        answerType: 'checkbox',
        options: [
          { text: 'TypeScript', isCorrect: true },
          { text: 'Python', isCorrect: false },
          { text: 'Java', isCorrect: true },
          { text: 'JavaScript', isCorrect: false },
          { text: 'C#', isCorrect: true },
        ],
      },
      {
        question: '¿Qué significa la sigla SQL?',
        answerType: 'shortText',
        correctText: 'Structured Query Language',
      },
      {
        question: 'El código HTTP 404 indica que el recurso no fue encontrado.',
        answerType: 'boolean',
        options: [
          { text: 'Verdadero', isCorrect: true },
          { text: 'Falso', isCorrect: false },
        ],
      },
    ],
  },
];

const cargar = async (): Promise<void> => {
  // Borrar los quizzes alcanza: las relaciones tienen onDelete Cascade, asi
  // que PostgreSQL se lleva puestas sus preguntas y las opciones de esas.
  await prisma.quiz.deleteMany();

  for (const quiz of quizzes) {
    await prisma.quiz.create({
      data: {
        title: quiz.title,
        questions: {
          create: quiz.questions.map((q, i) => ({
            order: i,
            question: q.question,
            answerType: q.answerType,
            correctText: q.correctText ?? null,
            options: {
              create: (q.options ?? []).map((o, j) => ({
                order: j,
                text: o.text,
                isCorrect: o.isCorrect,
              })),
            },
          })),
        },
      },
    });
  }

  const preguntas = quizzes.reduce((acc, q) => acc + q.questions.length, 0);
  console.log(`Seed listo: ${quizzes.length} quizzes, ${preguntas} preguntas.`);
};

try {
  await cargar();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
