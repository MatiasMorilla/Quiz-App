# Zod desde cero

Versión verificada al escribir esto: `zod` 4.6.7.

```
npm i zod
```

---

## 1. La idea que destraba todo

**Un schema de Zod es un valor, no un tipo.**

Esa frase parece una sutileza y es la clave entera.

Un tipo de TypeScript vive solo mientras escribís. `tsc` lo lee, te avisa si algo no cierra, y
después lo **borra**: el JavaScript que corre no tiene tipos. Por eso no podés preguntarle nada a
un tipo en tiempo de ejecución, no existe.

Un schema de Zod es un objeto de JavaScript común y corriente. Existe cuando el programa corre,
lo podés guardar en una variable, pasarlo por parámetro, y tiene métodos que podés llamar.

```ts
import { z } from "zod";

const esquemaTitulo = z.string();   // esto es un VALOR, está ahí en memoria

esquemaTitulo.parse("Hola");        // le puedo preguntar cosas cuando el programa corre
```

Eso es todo lo que Zod es: una forma de describir la forma de un dato con objetos de JavaScript,
para poder verificarla cuando ya no hay TypeScript.

---

## 2. Los bloques básicos

```ts
z.string()
z.number()
z.boolean()
z.null()

z.array(z.string())                  // un array de strings

z.object({                           // un objeto con estos campos
  text: z.string(),
  isCorrect: z.boolean(),
})

z.enum(["boolean", "shortText", "checkbox"])   // uno de estos valores exactos
```

Los `z.object` se anidan igual que los objetos normales, porque cada campo recibe otro schema:

```ts
z.object({
  title: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
    })
  ),
})
```

### Campos que pueden faltar

Tres cosas distintas que se confunden siempre:

```ts
z.string().optional()    // puede no venir (undefined)
z.string().nullable()    // puede venir null
z.string().nullish()     // cualquiera de las dos
z.string().default("")   // si no viene, lo completa con ""
```

Tu `correctText` del backend es `string | null` y además opcional al crear, así que ahí va
`.nullish()`.

---

## 3. `parse` y `safeParse`

Un schema tiene dos formas de usarse y la diferencia importa.

**`parse` devuelve el dato o tira una excepción:**

```ts
const datos = esquema.parse(algo);   // si está mal, throw ZodError
```

Lo usás cuando que el dato esté mal es un bug. Por ejemplo, la respuesta de tu propia API: si
viene con otra forma, querés enterarte fuerte.

**`safeParse` nunca tira nada:**

```ts
const resultado = esquema.safeParse(algo);

if (!resultado.success) {
  console.log(resultado.error.issues);   // array con cada problema encontrado
  return;
}

resultado.data;   // acá TypeScript ya sabe que es válido y está tipado
```

Lo usás en formularios, donde que el dato esté mal **es lo normal** y querés mostrar mensajes,
no romper la pantalla.

Fijate el detalle: después del `if (!resultado.success)`, TypeScript sabe que `resultado.data`
existe. Es el mismo *narrowing* que ya usaste con `instanceof` en el backend.

Cada item de `error.issues` te dice **qué** falló y **dónde**:

```
{ path: ["questions", 0, "options"], message: "...", code: "..." }
```

Ese `path` es lo que después el formulario usa para poner el mensaje al lado del campo correcto.

---

## 4. `z.infer`: el tipo sale del schema

Esto es lo que hace que no sea trabajo duplicado.

```ts
const optionSchema = z.object({
  text: z.string(),
  isCorrect: z.boolean(),
});

type Option = z.infer<typeof optionSchema>;
// type Option = { text: string; isCorrect: boolean }
```

Escribís la forma **una vez**, como schema, y el tipo de TypeScript se deriva solo.

Ojo con el `typeof`: `optionSchema` es un valor, y `z.infer` necesita su *tipo*. `typeof` en
posición de tipo es el operador que convierte un valor en su tipo. Sin eso no compila.

Esto reemplaza tu `types/quiz.ts` escrito a mano: en vez de mantener el tipo y la validación en
paralelo, hay una sola fuente y si cambiás el schema, el tipo cambia con él.

---

## 5. Validaciones encadenadas

Cada método devuelve un schema nuevo, así que se encadenan:

```ts
z.string().min(1, "El título es obligatorio")
z.string().trim().min(3, "Mínimo 3 caracteres").max(100)
z.array(z.string()).min(1, "Agregá al menos una pregunta")
z.number().int().positive()
```

El segundo argumento es el mensaje que vas a mostrar. Si no lo ponés, Zod genera uno en inglés
tipo "String must contain at least 1 character(s)", que no querés mostrarle a un usuario.

**Los schemas son inmutables.** `.min()` no modifica el schema, devuelve uno nuevo. Por eso
siempre tenés que asignar el resultado de la cadena.

---

## 6. `refine` y `superRefine`: reglas que cruzan campos

`z.object` mira cada campo por separado. No puede expresar "si el tipo es boolean, entonces tiene
que haber exactamente 2 opciones", porque eso depende de dos campos a la vez.

Para eso hay dos herramientas.

**`.refine`** agrega una condición sobre el objeto entero:

```ts
z.object({ ... }).refine(
  (pregunta) => pregunta.answerType !== "boolean" || pregunta.options.length === 2,
  { message: "Verdadero o falso necesita 2 opciones", path: ["options"] }
);
```

Se lee raro por la negación. La condición tiene que dar `true` cuando está **bien**. Por eso el
patrón es "o no es de este tipo, o cumple la regla".

**`.superRefine`** es la versión para varias reglas, y es la que te conviene con tres tipos de
pregunta:

```ts
z.object({ ... }).superRefine((pregunta, ctx) => {
  if (pregunta.answerType === "boolean" && pregunta.options.length !== 2) {
    ctx.addIssue({
      code: "custom",
      message: "Verdadero o falso necesita exactamente 2 opciones",
      path: ["options"],
    });
  }

  // acá van las otras reglas, cada una con su if y su addIssue
});
```

Las ventajas sobre `.refine`: podés agregar **varios** errores en una sola pasada, cada uno con
su propio `path` y su propio mensaje, y la condición se escribe en positivo (`if está mal`), que
se lee mucho mejor que la doble negación.

El `path` es relativo al objeto que estás validando. Si el `superRefine` está en el schema de una
pregunta, `["options"]` apunta a las opciones de esa pregunta.

---

## 7. Componer schemas

Los schemas se guardan en variables y se reusan. Para tu quiz son tres niveles, y conviene
armarlos de adentro hacia afuera:

```ts
const optionSchema = z.object({
  text: z.string().min(1, "La opción no puede estar vacía"),
  isCorrect: z.boolean(),
});

const questionSchema = z.object({
  question: z.string().min(1, "Escribí la pregunta"),
  answerType: z.enum(["boolean", "shortText", "checkbox"]),
  correctText: z.string().nullish(),
  options: z.array(optionSchema),
}).superRefine((pregunta, ctx) => {
  // tus tres reglas, las mismas que ya escribiste en validateQuizz del backend
});

export const createQuizSchema = z.object({
  title: z.string().min(1, "El quiz necesita un título"),
  questions: z.array(questionSchema).min(1, "Agregá al menos una pregunta"),
});

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
```

Las reglas del `superRefine` las dejo a vos a propósito: ya las tenés escritas en
`validateQuizz` del backend, y pasarlas es traducción directa. Mirá los `if` que escribiste ahí
y convertí cada uno en un `addIssue`.

Un detalle de orden: `.superRefine` devuelve un schema igual pero "cerrado". Si después querés
agregarle campos con `.extend()`, hacelo **antes** del refine, porque sobre el resultado del
refine ya no podés extender.

---

## 8. Enganchado al formulario

Una sola línea, y está explicado en la otra guía:

```tsx
useForm<CreateQuizInput>({
  resolver: zodResolver(createQuizSchema),
  defaultValues: { title: "", questions: [] },
});
```

El `path` que pusiste en cada `addIssue` es exactamente donde React Hook Form va a dejar el
mensaje dentro de `formState.errors`. Por eso vale la pena ponerlo bien.

---

## 9. Cosas para saber antes de buscar en Google

**Zod 4 cambió cómo se personalizan los errores.** Vas a encontrar tutoriales con
`{ message: "..." }` y otros con `{ error: "..." }`. El atajo de pasar el mensaje como string
suelto (`.min(1, "texto")`) funciona en las dos versiones, así que en la duda usá ese. Y si el
editor te subraya algo, el autocompletado de tu versión instalada manda sobre cualquier tutorial.

**`z.enum` vs union de literales.** `z.enum(["a","b"])` es lo normal para un conjunto fijo de
strings. No lo confundas con el `enum` de TypeScript ni con el `AnswerType` de Prisma: son tres
cosas distintas que representan lo mismo.

**`parse` tira `ZodError`,** y los detalles están en `.issues`, no en `.message`. Si lo mostrás
directo vas a ver un JSON enorme.

**El schema valida lo que entra, no lo que tenés.** Si le pasás un objeto con campos de más, Zod
los **saca** del resultado en vez de rechazarlos. Es lo que normalmente querés, pero sorprende la
primera vez.

---

## 10. Para arrancar

1. Creá `src/types/quiz.ts` o un archivo nuevo con `optionSchema` solo, y probalo con un
   `safeParse` desde cualquier lado. Mirá qué devuelve cuando está bien y cuando está mal.
2. Sumá `questionSchema` sin el `superRefine`.
3. Sumá `createQuizSchema` y el `z.infer`.
4. Recién ahí las reglas del `superRefine`, de a una, probando cada una.

El paso 1 es el que más te va a enseñar. Hacelo aunque parezca al pedo.
