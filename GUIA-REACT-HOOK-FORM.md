# React Hook Form + useFieldArray, desde cero

Versiones verificadas al escribir esto: `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.16
(acepta Zod 4), `zod` 4.6.7, React 19.3.1. Son compatibles entre sí.

```
npm i react-hook-form zod @hookform/resolvers
```

---

## 1. Por qué la API se siente rara

Esto explica el 80% de la confusión, así que va primero.

Con `useState`, cada tecla que apretás dispara un `setState`, y eso re-renderiza el componente.
Un formulario con 10 preguntas y 4 opciones cada una son 50 inputs: cada letra que escribís
vuelve a renderizar los 50.

React Hook Form no hace eso. Deja los inputs **no controlados**: el valor vive en el DOM, como
en el HTML de toda la vida, y la librería se guarda una referencia a cada input para leerlo
cuando lo necesita. Escribir no re-renderiza nada.

Por eso `register` se ve como se ve. Y por eso casi nunca vas a ver el valor de un campo en una
variable: no está en ningún estado de React, está en el input.

Consecuencia práctica: si querés *mostrar* en pantalla lo que el usuario escribió en otro lado,
ahí sí necesitás `watch`, que te suscribe a los cambios y vuelve a renderizar. Usalo solo cuando
lo necesites, porque es volver al comportamiento que la librería estaba evitando.

---

## 2. `useForm`: qué te devuelve

```tsx
const {
  register,       // conecta un input al formulario
  handleSubmit,   // envuelve tu función de submit
  control,        // el "objeto de control" interno; lo piden los hooks como useFieldArray
  formState,      // { errors, isSubmitting, isValid, isDirty }
  reset,          // vuelve a los valores iniciales (o a los que le pases)
  setValue,       // cambia un campo a mano
  getValues,      // lee valores sin suscribirte (no re-renderiza)
  watch,          // lee valores suscribiéndote (sí re-renderiza)
} = useForm<CreateQuizInput>({
  defaultValues: { title: "", questions: [] },
});
```

Dos cosas importantes del `defaultValues`:

- **Tipá el hook con tu tipo** (`useForm<CreateQuizInput>`). A partir de ahí TypeScript te
  autocompleta los nombres de los campos y te marca si escribís mal una ruta.
- **Los arrays tienen que estar declarados**, aunque sea vacíos. Si `questions` no existe en
  `defaultValues`, `useFieldArray` no tiene de dónde agarrarse.

---

## 3. `register`: qué hace realmente

```tsx
<input {...register("title")} />
```

`register("title")` devuelve un objeto con cuatro props: `{ name, onChange, onBlur, ref }`.
El spread las pega en el input. Eso es todo. No hay magia: es la librería diciéndole al input
"llamate `title` y avisame cuando cambies".

El string que le pasás es el **nombre del campo**, y tiene que coincidir con la forma de tu tipo.

---

## 4. `handleSubmit`

```tsx
<form onSubmit={handleSubmit(onSubmit)}>
```

`handleSubmit` envuelve tu función. Hace tres cosas: frena el submit nativo del navegador,
corre la validación, y **solo si pasa** llama a tu función con los datos ya armados y tipados.

```tsx
const onSubmit = async (data: CreateQuizInput) => {
  await createQuiz(data);   // tu service
};
```

Si la validación falla, tu función no se ejecuta y los errores aparecen en `formState.errors`.

Para el botón, `formState.isSubmitting` ya te dice si está en vuelo. No necesitás un `useState`
para eso.

---

## 5. `useFieldArray`: el corazón del asunto

Resuelve una sola cosa: **una lista de campos cuya cantidad cambia en tiempo de ejecución.**

```tsx
const { fields, append, remove } = useFieldArray({
  control,              // el que te dio useForm
  name: "questions",    // la ruta del array dentro del formulario
});
```

Te devuelve más cosas (`prepend`, `insert`, `move`, `swap`, `replace`, `update`), pero con
`append` y `remove` cubrís lo que pide la consigna.

### Lo que casi todos entienden mal: `fields` NO son tus datos

`fields` es una copia que la librería mantiene **para que vos renderices**, no la fuente de la
verdad. Los valores reales viven en el formulario. Si el usuario escribe en un input, el valor
cambia en el formulario pero `fields` no se actualiza.

Entonces:

- Usá `fields` **solo** para saber cuántas filas dibujar y para el `key`.
- No leas `fields[i].question` esperando lo que el usuario escribió. Para eso está `getValues`
  o directamente los datos que te llegan en el submit.

Cada item de `fields` trae un `id` que genera la librería. **Ese es tu `key`.**

```tsx
{fields.map((field, index) => (
  <div key={field.id}>        // field.id, NUNCA index
    ...
  </div>
))}
```

Si usás el índice y borrás una fila del medio, React reusa los nodos equivocados y vas a ver
inputs con los valores de otra pregunta. Es el bug clásico de esto.

### Los nombres son rutas con puntos

Dentro del `map`, cada input se registra con la ruta completa:

```tsx
<input {...register(`questions.${index}.question`)} />
<select {...register(`questions.${index}.answerType`)}>
```

Así es como la librería sabe en qué lugar del objeto va ese valor. Si tipaste el `useForm`,
TypeScript valida esas rutas.

### `append` necesita el objeto completo

```tsx
append({ question: "", answerType: "boolean", correctText: null, options: [] });
```

No le pases `{}`. Si el item tiene un array adentro, declaralo vacío. Lo que le pases es
literalmente lo que va a tener esa fila nueva, así que si querés que una pregunta arranque con
dos opciones, ponelas acá.

`remove(index)` saca la fila de esa posición. `remove()` sin argumentos las borra todas.

---

## 6. Arrays anidados: preguntas con opciones

Acá está la parte estructural, y es la que te va a ordenar el componente.

Necesitás un `useFieldArray` para las preguntas, y **otro por cada pregunta** para sus opciones.
Pero no podés llamar un hook adentro de un `.map`: las reglas de hooks lo prohíben, porque React
necesita que la cantidad de hooks sea siempre la misma.

La única salida es que **cada fila de pregunta sea su propio componente**. Ahí adentro, el hook
se llama una sola vez por render, que es lo que React pide.

```
CreatePage
  useForm
  useFieldArray({ name: "questions" })
  └── QuestionField  (uno por pregunta)
        useFieldArray({ name: `questions.${index}.options` })
        └── los inputs de cada opción
```

El hijo necesita el `control`. Dos formas:

**Pasarlo por props** (lo que yo haría con dos niveles):

```tsx
<QuestionField control={control} index={index} />
```

**O envolver todo en `<FormProvider>`** y que el hijo lo saque con `useFormContext()`. Conviene
cuando el árbol es más profundo y pasar props se vuelve cadena de teléfono.

Y ojo con el `name` del hijo: es la ruta completa, `` `questions.${index}.options` ``, no
`"options"`.

---

## 7. Zod enchufado al formulario

```tsx
import { zodResolver } from "@hookform/resolvers/zod";

useForm<CreateQuizInput>({
  resolver: zodResolver(createQuizSchema),
  defaultValues: { title: "", questions: [] },
});
```

Con eso, `handleSubmit` corre tu schema antes de llamar a tu función, y los mensajes de Zod
aparecen en `formState.errors` en la ruta que corresponde:

```tsx
{errors.title && <p>{errors.title.message}</p>}
{errors.questions?.[index]?.question?.message}
```

**Truco práctico:** cuando no encuentres dónde quedó un error, hacé `console.log(errors)` en el
render. Los errores que apuntan al array entero (no a un campo) a veces caen bajo `.root`, y es
más rápido mirarlo una vez que adivinar.

### Las reglas condicionales de tu quiz

Tus tres tipos de respuesta tienen reglas distintas, y `z.object` solo mira campo por campo.
Para condiciones que cruzan campos existe `.superRefine`, que te deja agregar errores con la
ruta exacta donde los querés mostrar:

```ts
.superRefine((pregunta, ctx) => {
  if (pregunta.answerType === "boolean" && pregunta.options.length !== 2) {
    ctx.addIssue({
      code: "custom",
      message: "Verdadero o falso necesita exactamente 2 opciones",
      path: ["options"],
    });
  }
  // las demás reglas, igual
});
```

La diferencia con `.refine` es que `superRefine` puede agregar **varios** errores y cada uno con
su propio `path`. Con tres tipos de respuesta y reglas distintas por tipo, es el que querés.

El `path` es relativo al objeto que estás validando. Si el `superRefine` está en el schema de
una pregunta, `["options"]` alcanza.

---

## 8. Errores clásicos, para saltearlos

**El índice como `key`.** Ya está arriba, pero es el que más duele. `field.id`.

**Olvidarse el array en `defaultValues`.** Sin `questions: []`, `useFieldArray` no arranca.

**Esperar que `fields` tenga los valores escritos.** No los tiene. Es para renderizar.

**El `name` corto en el componente hijo.** Tiene que ser la ruta completa desde la raíz.

**Inputs numéricos.** Un `<input type="number">` devuelve **string**, no número. Si alguna vez
necesitás uno: `register("campo", { valueAsNumber: true })`. En tu formulario no hay, pero
aparece en toda entrevista.

**`watch` por las dudas.** Si lo usás "para ver qué hay", volvés a renderizar en cada tecla y
perdés la ventaja de la librería. Usalo solo cuando la pantalla tiene que reaccionar a un valor,
que en tu caso es uno solo: mostrar u ocultar los campos según el `answerType` elegido.

---

## 9. Orden sugerido para construirlo

1. El schema de Zod con `z.infer`, y borrás el tipo escrito a mano.
2. `CreatePage` con `useForm` y solo el campo `title`. Que mande y funcione.
3. `useFieldArray` de preguntas, con `append` y `remove`, sin opciones todavía.
4. El componente `QuestionField`, con su `useFieldArray` de opciones.
5. Los mensajes de error.
6. Las reglas condicionales del `superRefine`.

Cada paso anda solo. Si algo se rompe, sabés exactamente en cuál.
