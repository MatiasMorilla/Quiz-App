import { redirect } from "next/navigation";

// La consigna no pide nada en la raíz, pero si este archivo no existe
// la home tira 404. Así que manda a la lista y listo.
export default function Home() {
  redirect("/quizzes");
}
