import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class QuizzesService {
  constructor(private readonly prisma: PrismaService) {}

  private validateQuizz = (quizDto: CreateQuizDto): void => {
    quizDto.questions.forEach((q) => {
      const correctas = q.options.reduce(
        (acc, o) => (o.isCorrect ? acc + 1 : acc),
        0,
      );

      switch (q.answerType) {
        case 'boolean':
          {
            if (q.options.length !== 2 || correctas !== 1) {
              throw new BadRequestException(
                `La pregunta "${q.question}" que es de tipo boolean solo puede tener 2 opciones y debe tener 1 sola correcta`,
              );
            }

            if (q.correctText && q.correctText?.length > 0)
              throw new BadRequestException(
                `La pregunta "${q.question}" que es de tipo boolean no puede tener correctText`,
              );
          }
          break;
        case 'shortText':
          {
            if (
              q.options.length > 0 ||
              q.correctText == null ||
              q.correctText?.trim().length === 0
            ) {
              throw new BadRequestException(
                `La pregunta "${q.question}" que es de tipo shortText no debe tener opciones y debe tener un correctText`,
              );
            }
          }
          break;
        case 'checkbox':
          {
            if (q.options.length <= 1 || correctas < 1) {
              throw new BadRequestException(
                `La pregunta "${q.question}" debe tener 2 opciones o mas y debe tener 1 opcion correcta o mas.`,
              );
            }

            if (q.correctText && q.correctText?.length > 0)
              throw new BadRequestException(
                `La pregunta "${q.question}" que es de tipo checkbox no puede tener correctText`,
              );
          }
          break;
        default: {
          throw new BadRequestException(
            `Estado no soportado: ${String(q.answerType)}`,
          );
        }
      }
    });
  };

  create(quizDto: CreateQuizDto) {
    this.validateQuizz(quizDto);

    return this.prisma.quiz.create({
      data: {
        title: quizDto.title,
        questions: {
          create: quizDto.questions.map((q, i) => ({
            order: i,
            answerType: q.answerType,
            question: q.question,
            correctText: q.correctText ?? null,
            options: {
              create: q.options.map((o, j) => ({
                order: j,
                text: o.text,
                isCorrect: o.isCorrect ?? false,
              })),
            },
          })),
        },
      },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: { options: { orderBy: { order: 'asc' } } },
        },
      },
    });
  }

  findAll() {
    return this.prisma.quiz.findMany({
      select: {
        id: true,
        title: true,
        _count: { select: { questions: true } },
      },
    });
  }

  findOne(id: number) {
    return this.prisma.quiz
      .findUniqueOrThrow({
        where: { id: id },
        include: {
          questions: {
            orderBy: { order: 'asc' },
            include: { options: { orderBy: { order: 'asc' } } },
          },
        },
      })
      .catch((error) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2025'
        )
          throw new NotFoundException(`Quiz ${id} no encontrado`);
        throw error;
      });
  }

  remove(id: number) {
    return this.prisma.quiz
      .delete({
        where: { id: id },
      })
      .catch((error) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2025'
        )
          throw new NotFoundException(`Quiz ${id} no encontrado`);
        throw error;
      });
  }
}
