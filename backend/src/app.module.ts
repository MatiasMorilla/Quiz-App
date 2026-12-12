import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { QuizzesModule } from './quizzes/quizzes.module.js';

@Module({
  imports: [QuizzesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
