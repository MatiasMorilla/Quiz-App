import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AnswerType } from '../../generated/prisma/enums.js';
import { Type } from 'class-transformer';



class OptionDto {
    @IsString()
    text: string;

    @IsBoolean()
    isCorrect: boolean;
}


class QuestionDto {
    @IsString()
    question: string;

    @IsEnum(AnswerType)
    answerType: AnswerType;

    @IsOptional()
    @IsString()
    correctText?: string | null;

    @IsArray()
    @ValidateNested({each: true})
    @Type(() => OptionDto)
    options : OptionDto[]
}


export class CreateQuizDto {
    @IsString()
    title: string;

    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({each: true})
    @Type(() => QuestionDto)
    questions: QuestionDto[];
}
