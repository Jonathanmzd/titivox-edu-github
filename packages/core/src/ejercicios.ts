/**
 * Los ejercicios de práctica: su forma y las dos ayudas que usan las
 * pantallas. El contenido no está acá: sale de las semillas, ya construido por
 * `scripts/compilar-contenido.mjs`, y cambia en cada tanda.
 */

export interface ItemHueco {
  /** Para qué se usa el verbo en esta frase ("Edad", "Clima"…), si la sección lo define. */
  uso?: string;
  frase: string;
  opciones: readonly string[];
  correcta: string;
  /** Orienta sin dar la respuesta ("aquí · uno"). */
  pista?: string;
}

export interface RetoBloques {
  uso?: string;
  enunciado: string;
  traduccion: string;
  bloques: readonly string[];
}

export interface ItemError {
  uso?: string;
  pregunta: string;
  correcta: string;
  incorrecta: string;
  motivo: string;
}

export interface ItemTraduccion {
  uso?: string;
  enunciado: string;
  aceptadas: readonly string[];
  mostrar: string;
  /** Una respuesta que parece buena pero no lo es, con lo que hay que decirle. */
  trampa?: { respuesta: string; mensaje: string };
}

/** Minúsculas, un solo tipo de apóstrofo, sin espacios de más ni puntuación final. */
export function normalizarRespuesta(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/[.!?¿¡\s]+$/g, "")
    .replace(/^[¿¡\s]+/g, "")
    .trim();
}

/** Mezcla `items` y garantiza que no queden en el orden original. */
export function mezclar<T>(items: readonly T[]): T[] {
  if (items.length < 2) return [...items];
  let mezclado: T[];
  do {
    mezclado = [...items];
    for (let i = mezclado.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mezclado[i], mezclado[j]] = [mezclado[j], mezclado[i]];
    }
  } while (mezclado.every((x, i) => x === items[i]));
  return mezclado;
}
