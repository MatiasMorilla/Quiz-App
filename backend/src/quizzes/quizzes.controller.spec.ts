import { Test, TestingModule } from '@nestjs/testing';
import { QuizzesController } from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';

describe('QuizzesController', () => {
  let controller: QuizzesController;

  const serviceMock = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizzesController],
      providers: [
        {
          provide: QuizzesService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get<QuizzesController>(QuizzesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findOne delegates the id to the service', async () => {
    const quiz = { id: 7, title: 'Capitales', questions: [] };
    serviceMock.findOne.mockResolvedValue(quiz);

    await expect(controller.findOne(7)).resolves.toBe(quiz);
    expect(serviceMock.findOne).toHaveBeenCalledWith(7);
  });

  it('remove delegates the id to the service', async () => {
    const quiz = { id: 7, title: 'Capitales' };
    serviceMock.remove.mockResolvedValue(quiz);

    await expect(controller.remove(7)).resolves.toBe(quiz);
    expect(serviceMock.remove).toHaveBeenCalledWith(7);
  });
});
