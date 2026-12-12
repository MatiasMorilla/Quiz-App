# Guía de Prisma 7 para el Quiz Builder

Verificada contra el cliente generado en este proyecto: **Prisma 7.10.1**, Postgres, adapter `pg`.
Todo lo que está acá sale de `backend/generated/prisma`, no de un tutorial.

> **Supuestos del documento**
> - Los modelos se llaman `Quiz` y `Question`.
> - En `Question` el campo de relación se llama **`quizId`** y **`quiz`**. Si todavía tenés
>   `quizzeId` / `quizze`, renombralos antes de copiar los ejemplos.
> - El cliente generado vive en `backend/src/generated/prisma/` (adentro de `src`, porque
>   `tsconfig.build.json` tiene `rootDir: "./src"`). Desde cualquier carpeta hija directa de
>   `src` el import es `../generated/prisma/client.js`; ajustá los `../` según la profundidad.

---

## 1. Las cuatro piezas

Prisma no es una sola cosa. Son cuatro, y entender quién hace qué te ahorra el 90% de la confusión:

| Pieza | Dónde vive | Qué es |
|---|---|---|
| **Schema** | `prisma/schema.prisma` | La fuente de verdad. Describe tus tablas en lenguaje de Prisma |
| **Migraciones** | `prisma/migrations/` | El SQL versionado que lleva la base del estado A al B. **Va a git** |
| **Cliente generado** | `generated/prisma/` | Código TypeScript escrito a partir del schema. Es lo que importás. **No va a git** |
| **CLI** | `npx prisma ...` | La herramienta que lee el schema, escribe migraciones y genera el cliente |

El flujo mental es siempre el mismo: **tocás el schema → corrés una migración → se regenera el cliente → tus tipos cambian solos.**

---

## 2. Los comandos

| Comando | Qué hace |
|---|---|
| `npx prisma init` | Crea `schema.prisma`, `.env` y `prisma7.config.ts`. Una sola vez |
| `npx prisma migrate dev --name algo` | **El importante.** Compara el schema con la base, escribe el SQL en `prisma/migrations/`, lo aplica, y al final corre `generate` |
| `npx prisma generate` | Reescribe el cliente tipado. Lo necesitás a mano después de clonar el repo |
| `npx prisma studio` | Interfaz visual para ver y editar filas |
| `npx prisma migrate reset` | Borra la base y reaplica todas las migraciones desde cero. Solo en desarrollo |
| `npx prisma migrate deploy` | Aplica migraciones pendientes sin generar nuevas. Es el de producción |
| `npx prisma db push` | Aplica el schema **sin crear migración**. Para prototipar. No lo uses en este proyecto |
| `npx prisma validate` | Dice si el schema es válido sin tocar nada |
| `npx prisma format` | Ordena e indenta el schema |

### "Cambié el schema, ¿y ahora?"

```bash
npx prisma migrate dev --name agrego_opciones
```

Eso es todo. Si te pregunta algo raro sobre pérdida de datos, leé antes de decir sí.

Si la base quedó en un estado inconsistente mientras experimentás:

```bash
npx prisma migrate reset
```

### Si Prisma te ofrece actualizar a la 8

**No.** `8.0.0-rc.42` es un release candidate. Quedate en la 7.

---

## 3. El schema

### Tipos escalares

| Prisma | Postgres | TypeScript |
|---|---|---|
| `Int` | integer | `number` |
| `BigInt` | bigint | `bigint` |
| `Float` | double precision | `number` |
| `Decimal` | decimal | `Decimal` (objeto) |
| `String` | text | `string` |
| `Boolean` | boolean | `boolean` |
| `DateTime` | timestamp | `Date` |
| `Json` | jsonb | `JsonValue` |
| `Bytes` | bytea | `Uint8Array` |

Agregando `?` el campo es opcional (`String?` → `string | null`).
Agregando `[]` es una lista (`String[]`, solo en Postgres y Mongo).

### Atributos de campo

```prisma
id        Int      @id @default(autoincrement())
uuid      String   @id @default(uuid())
email     String   @unique
createdAt DateTime @default(now())
updatedAt DateTime @updatedAt          // se actualiza solo en cada update
titulo    String   @db.VarChar(200)    // tipo nativo de Postgres
nombre    String   @map("nombre_completo")  // la columna se llama distinto
```

> `@id` ya implica único. Poner `@id @unique` crea un índice extra al vicio.

### Atributos de modelo

```prisma
model Question {
  // ...
  @@index([quizId])                 // índice para acelerar búsquedas
  @@unique([quizId, orden])         // único compuesto
  @@map("preguntas")                // la tabla se llama distinto
}
```

### Enums

```prisma
enum AnswerType {
  boolean
  shortText
  checkbox
}
```

En TypeScript te llega como objeto y como tipo, importable directo:

```ts
import { AnswerType } from '../generated/prisma/enums.js';

AnswerType.checkbox            // 'checkbox'
let t: AnswerType = 'boolean'; // válido
let t: AnswerType = 'otra';    // error de compilación
```

### Relaciones uno a muchos

```prisma
model Quiz {
  id        Int        @id @default(autoincrement())
  title     String
  questions Question[]                 // lado "muchos", NO existe como columna
}

model Question {
  id     Int  @id @default(autoincrement())
  quizId Int                            // la columna real (foreign key)
  quiz   Quiz @relation(fields: [quizId], references: [id], onDelete: Cascade)
}
```

Tres cosas que confunden siempre:

1. `questions Question[]` **no es una columna**. Es una instrucción para Prisma de que la relación existe. La columna real está del otro lado (`quizId`).
2. `@relation(fields: [...], references: [...])` va **del lado que tiene la foreign key**.
3. `onDelete: Cascade` significa "si borrás el quiz, borrá sus preguntas". Sin eso, el `DELETE /quizzes/:id` te va a fallar con un error de foreign key. Las otras opciones son `Restrict`, `SetNull` y `NoAction`.

### Uno a uno y muchos a muchos

```prisma
// uno a uno: igual, pero sin [] y con @unique en la FK
model Perfil {
  usuarioId Int     @unique
  usuario   Usuario @relation(fields: [usuarioId], references: [id])
}

// muchos a muchos implícito: Prisma crea la tabla intermedia sola
model Post  { tags Tag[]   }
model Tag   { posts Post[] }
```

---

## 4. Leer datos

Todos los ejemplos asumen que estás dentro de un service con `private prisma: PrismaService` inyectado.

### Traer varios

```ts
const quizzes = await this.prisma.quiz.findMany();
```

### Traer uno

```ts
// por campo único: devuelve el objeto o null
const quiz = await this.prisma.quiz.findUnique({ where: { id } });

// por campo único: si no existe, TIRA una excepción
const quiz = await this.prisma.quiz.findUniqueOrThrow({ where: { id } });

// por cualquier condición, devuelve el primero
const quiz = await this.prisma.quiz.findFirst({ where: { title: 'Capitales' } });
const quiz = await this.prisma.quiz.findFirstOrThrow({ where: { ... } });
```

`findUnique` solo acepta en el `where` campos marcados `@id` o `@unique`. Para el resto, `findFirst`.

### `select` vs `include`

Son excluyentes en el mismo nivel. Si usás los dos, Prisma tira error.

```ts
// select: ELIGE qué campos traer (lo que no listás, no viene)
const quizzes = await this.prisma.quiz.findMany({
  select: { id: true, title: true },
});
// tipo: { id: number; title: string }[]

// include: trae TODO el modelo MÁS las relaciones que pidas
const quiz = await this.prisma.quiz.findUnique({
  where: { id },
  include: { questions: true },
});
// tipo: (Quiz & { questions: Question[] }) | null
```

Se pueden anidar y combinar:

```ts
const quiz = await this.prisma.quiz.findUnique({
  where: { id },
  select: {
    id: true,
    title: true,
    questions: {
      select: { id: true, question: true, answerType: true },
      orderBy: { orden: 'asc' },
    },
  },
});
```

### Contar relaciones — esto es lo que pide `GET /quizzes`

La consigna pide el título y **la cantidad** de preguntas, no las preguntas. No traigas todo para contarlo en JS: contalo en la base.

```ts
const quizzes = await this.prisma.quiz.findMany({
  select: {
    id: true,
    title: true,
    _count: { select: { questions: true } },
  },
});
// [{ id: 1, title: 'Capitales', _count: { questions: 5 } }]
```

Si querés devolver `{ id, title, questionCount }` al frontend, el mapeo lo hacés vos después. Es una línea y la API queda más limpia.

### El `where` completo

```ts
await this.prisma.quiz.findMany({
  where: {
    // igualdad
    title: 'Capitales',
    title: { equals: 'Capitales' },
    title: { not: 'Capitales' },

    // texto
    title: { contains: 'capi' },
    title: { contains: 'capi', mode: 'insensitive' },  // ignora mayúsculas
    title: { startsWith: 'Cap' },
    title: { endsWith: 'les' },

    // listas de valores
    id: { in: [1, 2, 3] },
    id: { notIn: [4] },

    // números y fechas
    id: { gt: 5, gte: 5, lt: 10, lte: 10 },
    createdAt: { gte: new Date('2026-01-01') },

    // nulos
    descripcion: null,
    descripcion: { not: null },

    // lógica
    AND: [{ title: { contains: 'a' } }, { id: { gt: 2 } }],
    OR:  [{ title: 'A' }, { title: 'B' }],
    NOT: { title: 'C' },

    // por la relación
    questions: { some:  { answerType: 'checkbox' } },  // tiene al menos una
    questions: { every: { answerType: 'boolean' } },   // todas cumplen
    questions: { none:  { answerType: 'shortText' } }, // ninguna
  },
});
```

Para listas escalares como tu `correctAnswers String[]`:

```ts
where: {
  correctAnswers: { has: 'Paris' },              // contiene ese valor
  correctAnswers: { hasEvery: ['Paris', 'Roma'] },
  correctAnswers: { hasSome: ['Paris', 'Roma'] },
  correctAnswers: { isEmpty: true },
}
```

### Ordenar y paginar

```ts
await this.prisma.quiz.findMany({
  orderBy: { title: 'asc' },
  // o varios criterios:
  orderBy: [{ title: 'asc' }, { id: 'desc' }],
  // o por cantidad de relacionados:
  orderBy: { questions: { _count: 'desc' } },

  take: 10,   // cuántos
  skip: 20,   // desde dónde
});
```

### Contar y agregar

```ts
const total = await this.prisma.quiz.count();
const conChecks = await this.prisma.quiz.count({
  where: { questions: { some: { answerType: 'checkbox' } } },
});

const stats = await this.prisma.question.aggregate({
  _count: true,
  _avg: { correctAnswerQty: true },
  _max: { correctAnswerQty: true },
});

const porTipo = await this.prisma.question.groupBy({
  by: ['answerType'],
  _count: true,
});
```

---

## 5. Escribir datos

### Crear uno simple

```ts
const quiz = await this.prisma.quiz.create({
  data: { title: 'Capitales' },
});
```

### Crear el quiz Y sus preguntas al mismo tiempo — *nested create*

**Esto es lo que necesitás para `POST /quizzes`.** No se hace en dos pasos: se anida el hijo dentro del `data` del padre. Prisma lo mete todo en una transacción solo, así que o entra todo o no entra nada.

```ts
const quiz = await this.prisma.quiz.create({
  data: {
    title: dto.title,
    questions: {
      create: dto.questions.map((q) => ({
        question: q.question,
        answerType: q.answerType,
        correctAnswers: q.correctAnswers,
      })),
    },
  },
  include: { questions: true },   // para devolver el quiz ya con sus preguntas
});
```

Las tres claves de esto:

1. **No pongas `quizId` en las preguntas.** Todavía no existe: Prisma lo rellena solo cuando inserta el padre. Si lo mandás, es error de tipos.
2. `create` dentro de una relación acepta **un objeto o un array**. Con `.map()` del DTO va directo.
3. El `include` al final no es opcional para tu endpoint: sin él, `quiz.questions` no viene en la respuesta.

Hermanos de `create` dentro de una relación:

```ts
questions: {
  create: [ ... ],          // crea registros nuevos
  createMany: { data: [...] },  // igual pero en un solo INSERT (sin devolver los hijos)
  connect: { id: 5 },       // vincula uno que YA existe
  connectOrCreate: {        // buscalo; si no está, crealo
    where: { id: 5 },
    create: { ... },
  },
}
```

### Crear muchos de golpe

```ts
// rápido, pero NO devuelve los registros creados
const r = await this.prisma.quiz.createMany({
  data: [{ title: 'A' }, { title: 'B' }],
  skipDuplicates: true,
});
r.count; // 2

// igual de rápido y SÍ los devuelve (Postgres)
const quizzes = await this.prisma.quiz.createManyAndReturn({
  data: [{ title: 'A' }, { title: 'B' }],
});
```

### Actualizar

```ts
const quiz = await this.prisma.quiz.update({
  where: { id },
  data: { title: 'Nuevo título' },
});

// varios de una
const r = await this.prisma.quiz.updateMany({
  where: { title: { contains: 'viejo' } },
  data: { title: 'Nuevo' },
});

// incrementar un número sin leerlo primero
await this.prisma.question.update({
  where: { id },
  data: { correctAnswerQty: { increment: 1 } },
});
// también: decrement, multiply, divide, set
```

Para listas escalares:

```ts
data: {
  correctAnswers: { set: ['Paris'] },   // reemplaza toda la lista
  correctAnswers: { push: 'Roma' },     // agrega al final
}
```

### Actualizar un padre y sus hijos a la vez

Acá está el patrón que te va a pedir el editor de quizzes, si lo hacés:

```ts
const quiz = await this.prisma.quiz.update({
  where: { id },
  data: {
    title: dto.title,
    questions: {
      deleteMany: {},                  // borra TODAS las preguntas del quiz
      create: dto.questions.map(...),  // y las recrea
    },
  },
  include: { questions: true },
});
```

Ese "borrar todo y recrear" es la opción simple y perfectamente defendible para un quiz. La alternativa fina es diferenciar qué se agregó, qué se editó y qué se borró, con `update`, `delete` y `create` anidados — más código y más chances de bug. **Decidí uno y escribí por qué en el README**: eso es exactamente lo que un entrevistador quiere escuchar.

Otras operaciones anidadas en un `update`:

```ts
questions: {
  update:     { where: { id: 1 }, data: { question: '...' } },
  updateMany: { where: { ... }, data: { ... } },
  delete:     { id: 1 },
  deleteMany: { answerType: 'boolean' },
  set:        [{ id: 1 }, { id: 2 }],   // reemplaza el conjunto de vinculados
  disconnect: { id: 1 },
}
```

### Upsert — crear o actualizar

```ts
const quiz = await this.prisma.quiz.upsert({
  where: { id },
  update: { title: dto.title },
  create: { title: dto.title },
});
```

### Borrar

```ts
// uno: tira error si no existe
const quiz = await this.prisma.quiz.delete({ where: { id } });

// varios: no tira error, devuelve cuántos borró
const r = await this.prisma.quiz.deleteMany({ where: { title: 'A' } });
r.count;
```

Con `onDelete: Cascade` en el schema, borrar el quiz borra sus preguntas solo. Sin eso, tendrías que borrar las preguntas primero o te lo rechaza la base.

---

## 6. Transacciones

Hay dos formas, y la diferencia importa.

### Batch: varias operaciones independientes, todo o nada

```ts
const [quiz, borradas] = await this.prisma.$transaction([
  this.prisma.quiz.create({ data: { title: 'A' } }),
  this.prisma.question.deleteMany({ where: { quizId: 3 } }),
]);
```

### Interactiva: cuando una operación depende del resultado de la anterior

```ts
const resultado = await this.prisma.$transaction(async (tx) => {
  const quiz = await tx.quiz.create({ data: { title: dto.title } });

  await tx.question.createMany({
    data: dto.questions.map((q) => ({ ...q, quizId: quiz.id })),
  });

  return tx.quiz.findUnique({
    where: { id: quiz.id },
    include: { questions: true },
  });
});
```

Reglas: usá **`tx`**, nunca `this.prisma`, dentro del callback (si usás el de afuera, esa query queda fuera de la transacción). Si el callback tira, se revierte todo. Y no metas adentro cosas lentas que no sean base de datos —un `fetch`, mandar un mail—, porque mantiene la transacción abierta y bloquea filas.

**Para tu `POST /quizzes` no necesitás nada de esto**: el nested create del punto 5 ya es atómico por dentro. La transacción interactiva te va a hacer falta cuando tengas dos escrituras que no se puedan anidar.

---

## 7. Errores

Prisma tira errores tipados. Los importás del namespace `Prisma`:

```ts
import { Prisma } from '../generated/prisma/client.js';
```

| Clase | Cuándo |
|---|---|
| `Prisma.PrismaClientKnownRequestError` | La base rechazó la operación. Trae un `.code` |
| `Prisma.PrismaClientValidationError` | Le pasaste argumentos mal formados |
| `Prisma.PrismaClientInitializationError` | No se pudo conectar (URL mal, base caída) |
| `Prisma.PrismaClientUnknownRequestError` | El resto |

Códigos que vas a ver en este proyecto:

| Código | Significa |
|---|---|
| `P2002` | Violación de restricción única |
| `P2025` | La operación dependía de un registro que no existe |
| `P2003` | Violación de foreign key |
| `P2000` | El valor es más largo que la columna |

### Cómo se traducen a HTTP en Nest

Esto es lo que separa una API prolija de una que devuelve 500 en todo:

```ts
import { NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

async remove(id: number) {
  try {
    return await this.prisma.quiz.delete({ where: { id } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') throw new NotFoundException(`No existe el quiz ${id}`);
      if (e.code === 'P2002') throw new ConflictException('Ya existe');
    }
    throw e;   // lo que no reconocés, no lo tapes
  }
}
```

Ese `throw e` final es importante: si te comés todos los errores, el día que falle la conexión vas a ver "no existe el quiz 5" y vas a buscar el bug donde no está.

La alternativa más limpia, cuando se repite en todos los métodos, es un **exception filter** de Nest que haga este mapeo una sola vez. Vale la pena si tenés más de tres endpoints.

---

## 8. Los tipos generados

No escribas a mano los tipos de lo que devuelve Prisma: derivalos.

```ts
import { Prisma, Quiz, Question } from '../generated/prisma/client.js';

// los modelos planos
let q: Quiz;        // { id, title }
let p: Question;    // { id, question, answerType, ... }

// un quiz CON sus preguntas
type QuizConPreguntas = Prisma.QuizGetPayload<{
  include: { questions: true };
}>;

// exactamente lo que devuelve tu findMany con _count
type QuizListado = Prisma.QuizGetPayload<{
  select: { id: true; title: true; _count: { select: { questions: true } } };
}>;
```

La ventaja: el día que agregues una columna al schema, estos tipos cambian solos y TypeScript te marca todos los lugares que hay que tocar. Un `interface` escrito a mano no hace eso.

---

## 9. El patrón en un service de Nest

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';

@Injectable()
export class QuizzesService {
  constructor(private readonly prisma: PrismaService) {}

  // ... tus métodos
}
```

Tres reglas:

1. **El `PrismaService` se inyecta en el constructor**, nunca se hace `new PrismaClient()` en un método: abrirías una conexión nueva por request hasta reventar el pool.
2. Para que esa inyección funcione, `QuizzesModule` tiene que tener `imports: [PrismaModule]`.
3. **El controller no toca Prisma jamás.** El controller recibe HTTP y delega; la base es asunto del service.

Lo que te toca a vos: los cuatro métodos. Con lo de arriba ya tenés todas las piezas —`create` anidado con `include`, `findMany` con `_count`, `findUnique` con `include`, `delete` con su `P2025`—. Armalos y si alguno no te cierra, me lo mostrás.

---

## 10. Errores comunes de la v7

Cosas que te van a morder, todas específicas de esta versión:

- **`import { PrismaClient } from '@prisma/client'` ya no existe.** Se importa desde `generated/prisma/client.js`.
- **El cliente generado es TypeScript, no JavaScript.** Si borrás `generated/`, nada compila hasta que corras `generate`.
- **Los imports relativos llevan `.js`.** El proyecto es ESM: `'./quizzes.service'` no resuelve, `'./quizzes.service.js'` sí. Aunque el archivo sea `.ts`.
- **`new PrismaClient()` sin adapter falla.** En la 7 hay que pasarle `new PrismaPg(url)`.
- **El `.env` no se lee solo en runtime.** `prisma7.config.ts` carga dotenv solo para el CLI.
- **`generated/` no va a git, `prisma/migrations/` sí.**
- **Después de clonar el repo**, antes de nada: `npm install && npx prisma generate`.
- **`Decimal` y `BigInt` no son `number`** y `JSON.stringify` los rompe. No los uses acá.

---

## 11. Seed

Un script que llena la base con datos de ejemplo. La consigna lo pide como opcional, y es barato:

```ts
// prisma/seed.ts
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });

async function main() {
  await prisma.quiz.create({
    data: {
      title: 'Quiz de ejemplo',
      questions: { create: [ /* una de cada tipo */ ] },
    },
  });
}

main().finally(() => prisma.$disconnect());
```

Se corre con `npx tsx prisma/seed.ts`. También se puede engancharlo a `prisma migrate reset` desde `prisma7.config.ts`; si lo querés automático, confirmá la clave exacta en la doc de tu versión.

---

## 12. Chuleta

```ts
// LEER
findMany({ where, select, include, orderBy, take, skip })
findUnique({ where: { id } })            // null si no está
findUniqueOrThrow({ where: { id } })     // excepción si no está
findFirst({ where })
count({ where })
aggregate({ _count, _avg, _max, _min, _sum })
groupBy({ by: ['campo'], _count })

// ESCRIBIR
create({ data, include })
createMany({ data: [], skipDuplicates })
createManyAndReturn({ data: [] })
update({ where, data })
updateMany({ where, data })
upsert({ where, create, update })
delete({ where })
deleteMany({ where })

// ANIDADO (dentro de data)
create / createMany / connect / connectOrCreate
update / updateMany / delete / deleteMany / set / disconnect

// TRANSACCIONES
$transaction([ op1, op2 ])
$transaction(async (tx) => { ... })

// CONEXIÓN
$connect() / $disconnect()

// SQL crudo (último recurso)
$queryRaw`SELECT * FROM "Quiz" WHERE id = ${id}`   // parametrizado, seguro
$executeRaw`...`                                    // para UPDATE/DELETE
```

> Nunca uses `$queryRawUnsafe` con algo que venga del usuario: es inyección SQL servida en bandeja.

---

**Fuentes:** la API de este documento se verificó leyendo `generated/prisma/internal/prismaNamespace.ts`,
`generated/prisma/models/Quiz.ts`, `generated/prisma/enums.ts` y `node_modules/@prisma/adapter-pg/dist/index.d.ts`
de este proyecto. Doc oficial: https://www.prisma.io/docs/v7
