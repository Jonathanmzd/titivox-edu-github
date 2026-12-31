/**
 * Del dato del banco al ejercicio. Un crudo es un objeto ("frase",
 * "es"/"en", "pregunta"…); `construir` lo valida con el validador de la
 * sección y arma el ejercicio con su respuesta. Si no pasa devuelve `null`.
 *
 * El validador `to_be` comprueba la gramática del verbo y calcula la
 * respuesta. El validador `ninguno` es para secciones de otros temas: sólo
 * comprueba la forma, y el ejercicio lleva su respuesta escrita.
 */

import { VERBOS, normalizar, palabras, respuestasCortas, verboCorrecto, verboParaSujeto } from "./gramatica.mjs";

export const VALIDADORES = ["to_be", "ninguno"];
export const TIPOS = ["hueco", "bloques", "error", "traduccion"];
const INTERFERENCIA = new Set(["have", "has", "had", "make", "makes", "do", "does"]);

/** Lo que la sección y la lección dicen sobre cómo construir y validar. */
export function contextoDe(configSeccion, tipo, configLeccion = {}) {
  const usos = new Map((configSeccion.usos ?? []).map((u) => [u.clave, { nombre: u.nombre, motivo: u.motivo }]));
  return { tipo, validador: configSeccion.validador ?? "to_be", modo: configLeccion.modo ?? null, usos };
}

/** Sólo letras latinas, puntuación, flechas y signos comunes. */
const esLatino = (texto) =>
  [...texto].every((c) => {
    const codigo = c.codePointAt(0);
    return codigo < 0x2b0 || (codigo >= 0x2000 && codigo <= 0x23ff);
  });

export function textoDe(valor, maximo) {
  if (typeof valor !== "string") return null;
  const limpio = valor.trim();
  return limpio.length > 0 && limpio.length <= maximo && esLatino(limpio) ? limpio : null;
}

const trozos = (texto) => texto.split(/\s+/).filter(Boolean);

/** `[válido, nombre del uso]`: si la sección define usos, el crudo tiene que
 * traer uno conocido. */
function usoDe(crudo, ctx) {
  if (ctx.usos.size === 0) return [true, null];
  const uso = ctx.usos.get(crudo.uso);
  return uso ? [true, uso.nombre] : [false, null];
}

const conPunto = (frase) => (".?!".includes(frase[frase.length - 1]) ? frase : `${frase}.`);

const sinPuntuacion = (palabra) => palabra.replace(/^[.,;:!?]+|[.,;:!?]+$/g, "").toLowerCase();

/** Una frase completa con su "to be" cambiado por un hueco. */
function conHueco(frase) {
  const lista = trozos(frase);
  const posiciones = lista.flatMap((w, i) => (VERBOS.has(sinPuntuacion(w)) ? [i] : []));
  if (posiciones.length !== 1 || posiciones[0] === 0) return null;
  const i = posiciones[0];
  lista[i] = "___" + lista[i].slice(lista[i].replace(/[.,;:!?]+$/, "").length);
  return lista.join(" ");
}

const huecos = (frase) => frase.split("___").length - 1;

/** Un hueco con sus opciones y su respuesta escritas. */
function huecoExplicito(crudo, frase, uso) {
  const { opciones } = crudo;
  const correcta = textoDe(crudo.correcta, 20);
  if (!Array.isArray(opciones) || opciones.length < 2 || opciones.length > 6 || !correcta) return null;
  const limpias = opciones.map((o) => textoDe(o, 20));
  if (!limpias.every(Boolean) || new Set(limpias).size !== limpias.length || !limpias.includes(correcta)) return null;
  const pista = crudo.pista ?? null;
  if (pista !== null && !textoDe(pista, 60)) return null;
  return { frase, opciones: limpias, correcta, pista: pista ? textoDe(pista, 60) : null, uso };
}

function hueco(crudo, ctx) {
  let frase = textoDe(crudo.frase, 80);
  const [ok, uso] = usoDe(crudo, ctx);
  if (!ok || !frase) return null;
  if ("opciones" in crudo) return huecos(frase) === 1 ? huecoExplicito(crudo, frase, uso) : null;
  if (ctx.validador !== "to_be") return null;
  if (!frase.includes("___")) frase = conHueco(frase);
  if (!frase || huecos(frase) !== 1) return null;
  const antes = palabras(frase.split("___")[0]);
  const verbo = antes.length <= 4 ? verboParaSujeto(antes) : null;
  if (verbo === null) return null;
  return { frase, opciones: ["am", "is", "are"], correcta: verbo, pista: null, uso };
}

function bloques(crudo, ctx) {
  const es = textoDe(crudo.es, 80);
  const en = textoDe(crudo.en, 60);
  const [ok, uso] = usoDe(crudo, ctx);
  if (!ok || !es || !en) return null;
  const n = trozos(en).length;
  if (ctx.validador === "to_be") {
    if (!verboCorrecto(en) || n < 3 || n > 7) return null;
  } else if (n < 2 || n > 10) return null;
  if (normalizar(es) === normalizar(en)) return null;
  return { enunciado: es.replace(/\.+$/, "").trim(), traduccion: en, bloques: trozos(en), uso };
}

function errorRespuestaCorta(crudo, afirmativa) {
  const pregunta = textoDe(crudo.pregunta, 60);
  if (!pregunta || !pregunta.endsWith("?") || trozos(pregunta).length > 8) return null;
  const resultado = respuestasCortas(pregunta, afirmativa);
  return resultado === null ? null : { pregunta, ...resultado, uso: null };
}

/** Dos frases, una bien y una mal, y por qué. */
function errorPar(crudo, ctx) {
  const pregunta = textoDe(crudo.pregunta, 80);
  const correcta = textoDe(crudo.correcta, 70);
  const incorrecta = textoDe(crudo.incorrecta, 70);
  const motivo = textoDe(crudo.motivo, 220);
  const [ok, uso] = usoDe(crudo, ctx);
  if (!(ok && pregunta && correcta && incorrecta && motivo)) return null;
  if (normalizar(correcta) === normalizar(incorrecta)) return null;
  return { pregunta, correcta, incorrecta, motivo, uso };
}

/** La trampa es la frase de quien traduce palabra por palabra. */
function errorInterferencia(crudo, ctx) {
  const es = textoDe(crudo.es, 60);
  const correcta = textoDe(crudo.correcta, 50);
  const incorrecta = textoDe(crudo.incorrecta, 50);
  const [ok, uso] = usoDe(crudo, ctx);
  if (!(ok && es && correcta && incorrecta && typeof crudo.uso === "string")) return null;
  if (!verboCorrecto(correcta) || verboCorrecto(incorrecta) || trozos(correcta).length > 8) return null;
  const deLaTrampa = new Set(palabras(incorrecta));
  if (![...INTERFERENCIA].some((w) => deLaTrampa.has(w))) return null;
  if ([...new Set(palabras(correcta))].filter((w) => deLaTrampa.has(w)).length < 2) return null;
  if (normalizar(correcta) === normalizar(incorrecta)) return null;
  return {
    pregunta: `“${es.replace(/\.+$/, "")}”`,
    correcta: conPunto(correcta),
    incorrecta: conPunto(incorrecta),
    motivo: ctx.usos.get(crudo.uso).motivo,
    uso,
  };
}

function traduccion(crudo, ctx) {
  const es = textoDe(crudo.es, 90);
  const [ok, uso] = usoDe(crudo, ctx);
  const en = typeof crudo.en === "string" ? [crudo.en] : crudo.en;
  if (!ok || !es || !Array.isArray(en) || en.length === 0) return null;
  const formas = en.map((e) => textoDe(e, 70));
  if (!formas.every(Boolean)) return null;
  const validas = [...new Set(formas)];
  if (ctx.validador === "to_be" && !validas.every(verboCorrecto)) return null;
  if (validas.map(normalizar).includes(normalizar(es))) return null;
  return {
    enunciado: es,
    aceptadas: [...new Set(validas.map(normalizar))],
    mostrar: validas.slice(0, 2).join(" / "),
    trampa: null,
    uso,
  };
}

/** El ejercicio de `crudo`, o `null` si no es válido para esta lección.
 * `afirmativa` sólo cuenta en el modo `respuesta_corta`. */
export function construir(crudo, ctx, afirmativa = true) {
  if (crudo === null || typeof crudo !== "object" || Array.isArray(crudo)) return null;
  if (!VALIDADORES.includes(ctx.validador)) return null;
  if (ctx.tipo === "hueco") return hueco(crudo, ctx);
  if (ctx.tipo === "bloques") return bloques(crudo, ctx);
  if (ctx.tipo === "traduccion") return traduccion(crudo, ctx);
  if (ctx.tipo !== "error") return null;
  if (ctx.modo === "par") return errorPar(crudo, ctx);
  if (ctx.validador !== "to_be") return null;
  if (ctx.modo === "interferencia") return errorInterferencia(crudo, ctx);
  return errorRespuestaCorta(crudo, afirmativa);
}

/** Todas las formas en que puede salir un crudo: una, salvo la respuesta
 * corta, que se pregunta en afirmativo o en negativo. */
export function variantesDe(crudo, ctx) {
  const formas = [construir(crudo, ctx, true), construir(crudo, ctx, false)].filter(Boolean);
  return [...new Map(formas.map((e) => [JSON.stringify(e), e])).values()];
}

/** Lo que se recuerda para no repetirle al estudiante el mismo ejercicio. */
export function claveDe(ejercicio, ctx) {
  if (ctx.tipo === "hueco") return ejercicio.frase;
  if (ctx.tipo === "bloques") return normalizar(ejercicio.traduccion);
  if (ctx.tipo === "error") {
    return ctx.modo === "interferencia" || ctx.modo === "par" ? normalizar(ejercicio.correcta) : ejercicio.pregunta;
  }
  return ejercicio.enunciado;
}

/** "Responde X afirmativamente": la respuesta es "Yes, he is." y la trampa,
 * la que casi todos escriben, "Yes, he's.". */
export function respuestaCortaDe(pregunta) {
  const resultado = respuestasCortas(pregunta, true);
  if (resultado === null) return null;
  const { correcta, incorrecta } = resultado;
  return {
    enunciado: `Responde “${pregunta}” afirmativamente con una respuesta corta.`,
    aceptadas: [...new Set([normalizar(correcta), normalizar(correcta).replace(/,/g, "")])],
    mostrar: correcta,
    trampa: {
      respuesta: normalizar(incorrecta),
      mensaje: `Cuidado: en una respuesta corta afirmativa no se contrae. Es “${correcta.replace(/\.$/, "")}”.`,
    },
    uso: null,
  };
}
