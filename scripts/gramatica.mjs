/**
 * Las reglas del verbo "to be" en presente. Los ejercicios de las secciones
 * con el validador `to_be` se comprueban acá y su respuesta correcta la
 * calcula este código, no quien escribió el banco.
 */

const PRONOMBRES = { i: "am", he: "is", she: "is", it: "is", we: "are", you: "are", they: "are" };
const DEMOSTRATIVOS = { this: "is", that: "is", these: "are", those: "are" };
const SUJETOS = { ...PRONOMBRES, ...DEMOSTRATIVOS };
const DETERMINANTES = new Set(["my", "your", "his", "her", "our", "their", "the"]);
const COMO_RESPUESTA = { this: "it", that: "it", these: "they", those: "they", you: "I" };
const PREGUNTAS_CON_PALABRA = [
  "what time", "what colour", "what color", "how old", "how much", "what", "how", "where", "who", "which",
];
export const VERBOS = new Set(Object.values(SUJETOS));
const CONTRACCION = { am: "'m", is: "'s", are: "'re" };
const DE_CONTRACCION = Object.fromEntries(Object.entries(CONTRACCION).map(([k, v]) => [v, k]));
const NEGATIVA = { is: "isn't", are: "aren't" };
const BASE_NEGATIVA = { "isn't": "is", "aren't": "are" };

const de = (tabla, clave) => (Object.hasOwn(tabla, clave) ? tabla[clave] : null);

/** Igual que `normalizarRespuesta` de la app: lo que se compara con lo que
 * escribe el estudiante tiene que pasar por la misma limpieza. */
export function normalizar(texto) {
  return texto
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/[.!?¿¡\s]+$/, "")
    .replace(/^[¿¡\s]+/, "")
    .trim();
}

export function palabras(texto) {
  return normalizar(texto).match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
}

const verboBase = (palabra) => (VERBOS.has(palabra) ? palabra : de(BASE_NEGATIVA, palabra));

/** Lo que sigue a "what time", "how old"… (`null` si no empieza así). */
function quitarPalabraDePregunta(p) {
  if (["what's", "where's", "who's", "how's"].includes(p[0])) {
    p = [p[0].split("'")[0], "is", ...p.slice(1)];
  }
  for (const frase of PREGUNTAS_CON_PALABRA) {
    const partes = frase.split(" ");
    if (p.length > partes.length && partes.every((parte, i) => p[i] === parte)) return p.slice(partes.length);
  }
  return null;
}

/** El "to be" que pide un sujeto de varias palabras. Con determinante, el
 * número lo da la última: si acaba en "s" es plural. Ante la duda rechaza. */
function verboEsperado(sintagma) {
  if (sintagma.length >= 2) {
    const sustantivo = sintagma[sintagma.length - 1];
    const plural = sustantivo.endsWith("s") && !["ss", "us", "is"].some((f) => sustantivo.endsWith(f));
    const esperado = plural ? "are" : "is";
    if (DETERMINANTES.has(sintagma[0])) return esperado;
    if (de(DEMOSTRATIVOS, sintagma[0]) === esperado) return esperado;
    return null;
  }
  return de(DEMOSTRATIVOS, sintagma[0]);
}

/** "am", "is" o "are" para el sujeto de `sintagma`; `null` si no es seguro. */
export function verboParaSujeto(sintagma) {
  if (sintagma.length === 0) return null;
  if (sintagma.length === 1) return de(SUJETOS, sintagma[0]);
  return verboEsperado(sintagma);
}

function conSustantivo(p) {
  if (!DETERMINANTES.has(p[0]) && !(de(DEMOSTRATIVOS, p[0]) && verboBase(p[1]) === null)) return false;
  for (let i = 2; i < p.length; i++) {
    const base = verboBase(p[i]);
    if (base) return base === verboEsperado(p.slice(0, i));
  }
  return false;
}

/** La oración empieza por un sujeto y un "to be" que concuerdan, o es una
 * pregunta ("is she …", "how old are you"). */
export function verboCorrecto(oracion) {
  const p = palabras(oracion);
  if (p.length < 2) return false;

  const resto = quitarPalabraDePregunta(p);
  if (resto !== null) return resto.length >= 2 && VERBOS.has(resto[0]) && de(SUJETOS, resto[1]) === resto[0];

  if (VERBOS.has(p[0])) return p.length >= 3 && de(SUJETOS, p[1]) === p[0];

  if (p.length >= 3 && (DETERMINANTES.has(p[0]) || de(DEMOSTRATIVOS, p[0])) && verboBase(p[1]) === null) {
    return conSustantivo(p);
  }

  if (de(SUJETOS, p[0])) return verboBase(p[1]) === SUJETOS[p[0]];

  const corte = p[0].indexOf("'");
  if (corte > 0) {
    const sujeto = p[0].slice(0, corte);
    if (de(SUJETOS, sujeto)) return de(DE_CONTRACCION, p[0].slice(corte)) === SUJETOS[sujeto];
  }
  return false;
}

/** De "Is he a student?" saca ["he", "is"]; de "Are you …?", ["I", "am"]. */
function respuestaCorta(pregunta) {
  const p = palabras(pregunta);
  if (p.length < 3 || !["is", "are"].includes(p[0]) || !verboCorrecto(pregunta)) return null;
  const sujeto = de(COMO_RESPUESTA, p[1]) ?? p[1];
  return [sujeto, sujeto === "I" ? "am" : SUJETOS[p[1]]];
}

/** `{correcta, incorrecta, motivo}` de una respuesta corta. */
export function respuestasCortas(pregunta, afirmativa) {
  const base = respuestaCorta(pregunta);
  if (base === null) return null;
  const [sujeto, verbo] = base;
  if (afirmativa) {
    return {
      correcta: `Yes, ${sujeto} ${verbo}.`,
      incorrecta: `Yes, ${sujeto}${CONTRACCION[verbo]}.`,
      motivo: `En una respuesta corta afirmativa no se usa la contracción: es “Yes, ${sujeto} ${verbo}”.`,
    };
  }
  const correcta = verbo === "am" ? "No, I'm not." : `No, ${sujeto} ${NEGATIVA[verbo]}.`;
  return {
    correcta,
    incorrecta: `No, ${sujeto} ${verbo}.`,
    motivo: `Para decir que no hace falta la negación: “${correcta.replace(/\.$/, "")}”.`,
  };
}
