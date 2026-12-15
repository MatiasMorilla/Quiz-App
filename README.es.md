# Quiz Builder

*Read in [English](README.md).*

Aplicación para crear y consultar quizzes. El backend expone una API REST con NestJS y Prisma sobre PostgreSQL; el frontend es una app de Next.js con el App Router.

Las preguntas pueden ser de tres tipos: verdadero o falso, opción múltiple (con varias respuestas correctas) y respuesta corta. La pantalla de detalle es solo de lectura: muestra la estructura del quiz, no sirve para responderlo.

## Requisitos

- Node.js 20 o superior
- Una base PostgreSQL

## Puesta en marcha

Son dos aplicaciones separadas, cada una con su `package.json`. Hay que levantar las dos.

### 1. Base de datos

Si no tenés una base a mano, este comando te crea una hosteada gratis y te devuelve la cadena de conexión:

```bash
npx create-db
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Abrí el `.env` y pegá tu cadena de conexión en `DATABASE_URL`. Después, creá las tablas y levantá el servidor:

```bash
npx prisma migrate dev
npm run start:dev
```

Queda escuchando en `http://localhost:3000`.

### 3. Frontend

En otra terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Queda en `http://localhost:3001`.

El puerto no es casual: el backend ya ocupa el 3000, así que el script `dev` arranca Next con `-p 3001`. Ese mismo valor está en el `enableCors` del backend (`backend/src/main.ts`), así que si cambiás uno, cambiá el otro o el navegador va a bloquear los pedidos.

## Cómo crear un quiz

Entrá a `http://localhost:3001`, que te redirige al listado, y tocá **Crear quiz**. Poné un título, agregá preguntas con el botón de abajo y elegí el tipo de cada una.

El formulario valida con Zod antes de mandar nada, con las reglas de cada tipo:

| Tipo | Opciones | Respuesta escrita |
|---|---|---|
| Verdadero o falso | exactamente 2, una sola correcta | no lleva |
| Opción múltiple | 2 o más, al menos una correcta | no lleva |
| Respuesta corta | ninguna | obligatoria |

También se puede crear uno directo contra la API:

```bash
curl -X POST http://localhost:3000/quizzes \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Capitales",
    "questions": [
      {
        "question": "La capital de Perú es Lima",
        "answerType": "boolean",
        "options": [
          { "text": "Verdadero", "isCorrect": true },
          { "text": "Falso", "isCorrect": false }
        ]
      }
    ]
  }'
```

## API

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/quizzes` | Lista los quizzes con la cantidad de preguntas de cada uno |
| GET | `/quizzes/:id` | Devuelve un quiz con sus preguntas y opciones |
| POST | `/quizzes` | Crea un quiz completo |
| DELETE | `/quizzes/:id` | Borra un quiz y, en cascada, sus preguntas y opciones |

La validación de entrada es un `ValidationPipe` global con `whitelist` y `forbidNonWhitelisted`, así que cualquier campo que no esté en el DTO hace fallar el pedido con un 400.

## Scripts

### Backend

```bash
npm run start:dev     # servidor con watch
npm run lint          # oxlint
npm run format        # prettier --write
npm run test          # tests unitarios con vitest
npm run test:e2e      # tests end to end
```

### Frontend

```bash
npm run dev           # servidor de desarrollo en el 3001
npm run build         # build de producción
npm run lint          # eslint
npm run format        # prettier --write
npm run format:check  # falla si hay algo sin formatear, para CI
```

Una aclaración sobre el linter del backend: usa **oxlint**, no ESLint. No es una elección mía, es lo que trae el template de NestJS 12 por defecto. Hace el mismo trabajo y es bastante más rápido. Prettier sí es el mismo en las dos apps, con la misma configuración (`singleQuote` y `trailingComma: "all"`).

## Estructura

```
backend/
  prisma/schema.prisma        modelos Quiz, Question y Option
  src/quizzes/                controller, service y DTOs
  src/main.ts                 ValidationPipe global y CORS
frontend/
  src/app/                    rutas del App Router
  src/components/             componentes de cliente
  src/services/quizzes.ts     llamadas a la API
  src/types/quiz.ts           tipos del backend y schemas de Zod
```

## Decisiones que vale la pena mencionar

**El listado y el detalle se renderizan en el servidor.** Son Server Components que llaman a la API directo, sin `useEffect` ni estado de carga. El `loading.tsx` de cada ruta se encarga del esqueleto mientras llegan los datos.

**El formulario de creación usa React Hook Form con inputs no controlados.** Un quiz con varias preguntas, cada una con sus opciones, es un formulario anidado y dinámico; con un estado por input cada tecla volvería a renderizar todo el árbol.

**La validación está escrita una sola vez por lado.** En el frontend, un schema de Zod del que se deriva el tipo de TypeScript con `z.infer`, así no hay un tipo y una validación que puedan quedar desincronizados. En el backend, los decoradores de `class-validator` sobre el DTO.

**Un quiz que no existe no es un error.** `getQuiz` devuelve `null` cuando la API responde 404, y la pantalla llama a `notFound()`. Cualquier otra falla sí se lanza y la atrapa el `error.tsx`, que muestra una pantalla genérica: en producción Next borra el mensaje del error y deja solo un `digest`, así que la pantalla no depende de ese texto.
