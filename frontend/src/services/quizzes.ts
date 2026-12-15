import { CreateQuizInput, Quiz, QuizListItem } from "@/types/quiz";
import { ApiError } from "./ApiError";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("Falta NEXT_PUBLIC_API_URL en el .env");
}


const buildApiError = async (res: Response): Promise<Error> => {
  const texto = await res.text();

  let mensaje = texto;
  try {
    mensaje = JSON.parse(texto).message ?? texto;
  } catch {
    // no era JSON, me quedo con el texto crudo
  }

  return new ApiError(`${res.status} ${mensaje}`, res.status);
};

export const getAllQuizzes = async (): Promise<QuizListItem[]> => {
    const res = await fetch(`${API_URL}/quizzes`, {
        method: 'GET', 
        headers: {
            'Accept': 'application/json',      
        }
    });

    if (!res.ok) throw await buildApiError(res);

    return await res.json();
}

export const getQuiz = async (id: number) : Promise<Quiz | null> => {
    const res = await fetch(`${API_URL}/quizzes/${id}`, {
        method: 'GET', 
        headers: {
            'Accept': 'application/json',      
        }
    });

    if (res.status === 404) return null;
    if (!res.ok) throw await buildApiError(res);
    
    return await res.json();
}

export const deleteQuiz = async (id: number): Promise<Quiz> => {
    const res = await fetch(`${API_URL}/quizzes/${id}`, {
        method: 'DELETE', 
        headers: {
            'Accept': 'application/json',      
        }
    });

    if (!res.ok) throw await buildApiError(res);

    return await res.json();
}

export const createQuiz = async (quiz: CreateQuizInput): Promise<Quiz> => {
    const res = await fetch(`${API_URL}/quizzes/`, {
        method: 'POST', 
        headers: {
            'Accept': 'application/json',   
            'Content-Type': 'application/json', 
        },
        body: JSON.stringify(quiz)
    });

    if (!res.ok) throw await buildApiError(res);

    return await res.json();
}