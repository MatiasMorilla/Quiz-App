import { Test, TestingModule } from '@nestjs/testing';
import { QuizzesService } from './quizzes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { AnswerType } from '../generated/prisma/enums.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { exec } from 'child_process';
import { error } from 'console';
import e from 'express';
import { Prisma } from '../generated/prisma/client.js';

describe('QuizzesService', () => {
  let service: QuizzesService;

  const prismaMock = {
    quiz : {
      create: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn()
    }
  }

  beforeEach(async () => {
    vi.resetAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService, 
        {
          provide: PrismaService,
          useValue: prismaMock
        }
      ],
    }).compile();

    service = module.get<QuizzesService>(QuizzesService);
  });


  describe('create', () => {
    
    it('should throw a BadRequestException for invalid AnswerType', () => {
      const quizRoto = {
        title: "Roto",
        questions: [
          {
            question: "Esto debería fallar",
            answerType: "multipleChoice" as AnswerType,
            options: [{ "text": "a", "isCorrect": true }]
          }
        ]
      }

      expect(() => service.create(quizRoto)).toThrow(new BadRequestException(`Estado no soportado: ${quizRoto.questions[0].answerType}`));
    });

    describe('mapping to the prisma query', () => {
      it('numbers questions and options from zero', async () => {
        const quizDto = {
          title: 'Quiz de prueba',
          questions: [
            {
              question: '¿2 + 2 = 4?',
              answerType: AnswerType.boolean,
              options: [
                { text: 'Sí', isCorrect: true },
                { text: 'No', isCorrect: false },
              ],
            },
            {
              question: '¿El operador === compara valor y tipo?',
              answerType: AnswerType.boolean,
              options: [
                { text: 'Verdadero', isCorrect: true },
                { text: 'Falso', isCorrect: false },
              ],
            },
          ],
        };

        await service.create(quizDto);

        expect(prismaMock.quiz.create).toHaveBeenCalled();

        const args = prismaMock.quiz.create.mock.calls[0][0];

        expect(args.data.questions.create[0].order).toBe(0);
        expect(args.data.questions.create[1].order).toBe(1);
        expect(args.data.questions.create[0].options.create[0].order).toBe(0);
        expect(args.data.questions.create[0].options.create[1].order).toBe(1);
      });

      it('sets correctText to null when the DTO omits it', async () => {
        const quizDto = {
          title: 'Quiz de prueba',
          questions: [
            {
              question: '¿2 + 2 = 4?',
              answerType: AnswerType.boolean,
              options: [
                { text: 'Sí', isCorrect: true },
                { text: 'No', isCorrect: false },
              ],
            },
            {
              question: '¿El operador === compara valor y tipo?',
              answerType: AnswerType.boolean,
              options: [
                { text: 'Verdadero', isCorrect: true },
                { text: 'Falso', isCorrect: false },
              ],
            },
          ],
        };

        await service.create(quizDto);

        expect(prismaMock.quiz.create).toHaveBeenCalled();
        
        const args = prismaMock.quiz.create.mock.calls[0][0];
        
        expect(args.data.questions.create[0].correctText).toBeNull();
      });
    });

    describe('boolean questions', () => {
      it('accepts a valid question', () => {
        const quiz = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "options": [
                { "text": "Sí", "isCorrect": true },
                { "text": "No", "isCorrect": false },
              ]
            }
          ]
        }

        expect(() => service.create(quiz)).not.toThrow();
        expect(prismaMock.quiz.create).toHaveBeenCalledTimes(1);
      });

      it('rejects a question with more than two options', () => {
        const quizRoto = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "options": [
                { "text": "Sí", "isCorrect": true },
                { "text": "No", "isCorrect": false },
                { "text": "No se", "isCorrect": false }
              ]
            }
          ]
        }

        expect(() => service.create(quizRoto)).toThrow(BadRequestException);
      });

      it('rejects a question with only one option', () => {
        const quizRoto = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "options": [
                { "text": "Sí", "isCorrect": true }
              ]
            }
          ]
        }

        expect(() => service.create(quizRoto)).toThrow(BadRequestException);
      });

      it('rejects a question where both options are correct', () => {
        const quizRoto = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "options": [
                { "text": "Sí", "isCorrect": true },
                { "text": "No", "isCorrect": true },
              ]
            }
          ]
        }

        expect(() => service.create(quizRoto)).toThrow(BadRequestException);
      });
      
      it('rejects a question with no correct option', () => {
         const quizRoto = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "options": [
                { "text": "Sí", "isCorrect": false },
                { "text": "No", "isCorrect": false },
              ]
            }
          ]
        }

        expect(() => service.create(quizRoto)).toThrow(BadRequestException);
      });   

      it('rejects a question that includes correctText', () => {
        const quizRoto = {
          "title": "Quiz de prueba",
          "questions": [
            {
              "question": "¿2 + 2 = 4?",
              "answerType": AnswerType.boolean,
              "correctText": 'Si',
              "options": [
                { "text": "Sí", "isCorrect": true },
                { "text": "No", "isCorrect": false },
              ]
            }
          ]
        }

        const errorMsg = `La pregunta "${quizRoto.questions[0].question}" que es de tipo boolean no puede tener correctText`;
        expect(() => service.create(quizRoto)).toThrow(new BadRequestException(errorMsg));
      });
    });

    describe('shortText questions', () => {
      it('accepts a valid question', () => {
        const quizShortText = {
          "title": "Pregunta",
          "questions": [
            {
                question: '¿2 + 2?',
                answerType: AnswerType.shortText,
                correctText: '4',
                options: [],
              }
          ]
        }
        
        expect(() => service.create(quizShortText)).not.toThrow();
        expect(prismaMock.quiz.create).toHaveBeenCalledTimes(1);
      });

      it('rejects a question with options', () => {
        const quizShortTextWithOptions = {
          "title": "Roto",
          "questions": [
            {
                question: '¿2 + 2?',
                answerType: AnswerType.shortText,
                correctText: '4',
                options: [
                  { text: '4', isCorrect: true },
                  { text: '3', isCorrect: false },
                ],
              }
          ]
        }

        expect(() => service.create(quizShortTextWithOptions)).toThrow(BadRequestException);
      });

      it('rejects a question with no correctText', () => {
        const quizShortTextWithNoCorrectText = {
          "title": "Roto",
          "questions": [
            {
                question: '¿2 + 2?',
                answerType: AnswerType.shortText,
                options: [],
              }
          ]
        }
        
        expect(() => service.create(quizShortTextWithNoCorrectText)).toThrow(BadRequestException);
      });

      it('rejects a question whose correctText is only whitespace', () => {
        const quizShortTextWithWhitespace = {
          "title": "Roto",
          "questions": [
            {
                question: '¿2 + 2?',
                answerType: AnswerType.shortText,
                correctText: '  ',
                options: [],
              }
          ]
        }
        
        expect(() => service.create(quizShortTextWithWhitespace)).toThrow(BadRequestException);
      });
    });

    describe('checkbox questions', () => {

      it('rejects a question with fewer than two options', () => {
        const quizCheckboxWith1Option = {
            "title": "Roto",
            "questions": [
              {
                "question": "¿Cuáles de los siguientes son tipos primitivos en JavaScript?",
                "answerType": AnswerType.checkbox,
                "options": [
                  { "text": "string", "isCorrect": true }
                ]
              }
            ]
        }
        expect(() => service.create(quizCheckboxWith1Option)).toThrow(BadRequestException);
      });

      it('rejects a question with no correct option', () => {
        const quizCheckboxWithNoCorrectOption = {
            "title": "Roto",
            "questions": [
              {
                "question": "¿Cuáles de los siguientes son tipos primitivos en JavaScript?",
                "answerType": AnswerType.checkbox,
                "options": [
                  { "text": "string", "isCorrect": false },
                  { "text": "number", "isCorrect": false },
                  { "text": "array", "isCorrect": false },
                  { "text": "symbol", "isCorrect": false },
                  { "text": "object", "isCorrect": false }
                ]
              }
            ]
        }
        expect(() => service.create(quizCheckboxWithNoCorrectOption)).toThrow(BadRequestException);
      });

      it('rejects a question with correctText', () => {
        const quizCheckboxWithCorrectText = {
            "title": "Roto",
            "questions": [
              {
                "question": "¿Cuáles de los siguientes son tipos primitivos en JavaScript?",
                "answerType": AnswerType.checkbox,
                "correctText": 'string',
                "options": [
                  { "text": "string", "isCorrect": true },
                  { "text": "number", "isCorrect": false }
                ]
              }
            ]
        }

        expect(() => service.create(quizCheckboxWithCorrectText)).toThrow(BadRequestException);
      });
    });
  });

  describe('findOne', () => {
    it('returns the quiz finded', async () => {
      const mockQuiz = {id: 1, title: 'Quiz numero 1'};

      prismaMock.quiz.findUniqueOrThrow.mockResolvedValue(mockQuiz);

      const result = await service.findOne(1);

      expect(result).toBe(mockQuiz);
    });

    it('called with order by asc', async () => {
      const id = 1;

      prismaMock.quiz.findUniqueOrThrow.mockResolvedValue({});

      await service.findOne(id);

      expect(prismaMock.quiz.findUniqueOrThrow).toHaveBeenCalledWith({
        where: {id: id},
        include: {
          questions: {
            orderBy: {order: 'asc'},
            include: { options: {orderBy: {order: 'asc'}}}
          }
        }
      });
    });

    it('throws NotFoundException when Prisma reports P2025', () => {
      let id = 400000 ;

      const prismaNotFoundError = new Prisma.PrismaClientKnownRequestError(
        'No record was found for a query.',
        {
          code: 'P2025',
          clientVersion: '6.0.0',
        }
      );

      prismaMock.quiz.findUniqueOrThrow.mockRejectedValue(prismaNotFoundError);

      expect(() => service.findOne(id)).rejects.toThrow(NotFoundException);
      expect(prismaMock.quiz.findUniqueOrThrow).toHaveBeenCalledWith(expect.objectContaining({
        where: {"id": id}
      }));
    });

    it('rethrows any other error', () => {
      let id = 4 ;

      prismaMock.quiz.findUniqueOrThrow.mockRejectedValue(new Error("Otro error"));

      expect(() => service.findOne(id)).rejects.toThrow(new Error("Otro error"));
    });


  });

  describe('remove', () => {
    it('returns the deleted quiz', async () => {
      const mockQuiz = {id: 1, title: 'Quiz numero 1'};

      prismaMock.quiz.delete.mockResolvedValue(mockQuiz);

      const result = await service.remove(1);

      expect(result).toBe(mockQuiz);
    });

    it('called with where id', async () => {
      const id = 1;

      prismaMock.quiz.delete.mockResolvedValue({});

      await service.remove(id);

      expect(prismaMock.quiz.delete).toHaveBeenCalledWith({
        where: {id: id},
      });
    });

    it('throws NotFoundException when Prisma reports P2025', () => {
      let id = 400000 ;

      const prismaNotFoundError = new Prisma.PrismaClientKnownRequestError(
        'No record was found for a query.',
        {
          code: 'P2025',
          clientVersion: '6.0.0',
        }
      );

      prismaMock.quiz.delete.mockRejectedValue(prismaNotFoundError);

      expect(() => service.remove(id)).rejects.toThrow(NotFoundException);
      expect(prismaMock.quiz.delete).toHaveBeenCalledWith(expect.objectContaining({
        where: {"id": id}
      }));
    });

    it('rethrows any other error', () => {
      let id = 4 ;

      prismaMock.quiz.delete.mockRejectedValue(new Error("Otro error"));

      expect(() => service.remove(id)).rejects.toThrow(new Error("Otro error"));
    });
  });

  describe('findAll', () => {
    it('returns all the quizzes', async () => {
      const mockQuiz = [
        {id: 1, title: 'Quiz numero 1'},
        {id: 2, title: 'Quiz numero 2'}
      ];

      prismaMock.quiz.findMany.mockResolvedValue(mockQuiz);

      const result = await service.findAll();

      expect(result).toBe(mockQuiz);
    });

    it('called with _count', async () => {
      const mockQuiz = [
        {id: 1, title: 'Quiz numero 1'},
        {id: 2, title: 'Quiz numero 2'}
      ];

      prismaMock.quiz.findMany.mockResolvedValue(mockQuiz);

      await service.findAll();

      expect(prismaMock.quiz.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          title: true,
          _count: {select: {questions: true}}
        }
      });
    });

  });
});
