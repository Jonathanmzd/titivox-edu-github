/**
 * El avance del estudiante: qué aprobó, qué tiene en curso y por dónde
 * seguir. Se recuerda lo aprobado y se recomienda; nada se bloquea.
 *
 * Son funciones puras sobre un `Avance`; quién lo guarda es `endpoints`.
 */

import type { EstadoSeccion, IndicePublicado, SeccionResumen } from "./types";

export const UMBRAL_APROBACION = 0.8;

export interface AvanceLeccion {
  intentos: number;
  mejor_aciertos: number;
  mejor_total: number;
  aprobada_at: string | null;
  ultima_at: string;
}

export interface AvanceSeccion {
  aprobada_at: string | null;
  ultima_at: string;
}

/** Las claves son `módulo/sección/lección` y `módulo/sección`. */
export interface Avance {
  lecciones: Record<string, AvanceLeccion>;
  secciones: Record<string, AvanceSeccion>;
}

type Seccion = IndicePublicado["modulos"][number]["secciones"][number];

export const avanceVacio = (): Avance => ({ lecciones: {}, secciones: {} });

export const estadoDe = (p: AvanceSeccion | undefined): EstadoSeccion =>
  p === undefined ? "sin_empezar" : p.aprobada_at ? "aprobada" : "en_curso";

export const resumenDe = (modulo: string, s: Seccion, avance: Avance): SeccionResumen => ({
  ...s,
  estado: estadoDe(avance.secciones[`${modulo}/${s.slug}`]),
});

const aprobada = (modulo: string, s: Seccion, avance: Avance) =>
  estadoDe(avance.secciones[`${modulo}/${s.slug}`]) === "aprobada";

/** La primera sección sin aprobar que sigue a `despuesDe`; si no hay, la
 * primera sin aprobar de todo el módulo. */
export function siguienteDe(modulo: string, secciones: Seccion[], avance: Avance, despuesDe: string): Seccion | null {
  const desde = secciones.findIndex((s) => s.slug === despuesDe) + 1;
  const pendiente = (s: Seccion) => !aprobada(modulo, s, avance);
  return secciones.slice(desde).find(pendiente) ?? secciones.find(pendiente) ?? null;
}

/** Dónde retomar un módulo: la última sección practicada si no la aprobó, o
 * la siguiente sin aprobar. Sin nada practicado, la primera. */
export function paraContinuar(modulo: string, secciones: Seccion[], avance: Avance): Seccion | null {
  const ultimaAt = (s: Seccion) => avance.secciones[`${modulo}/${s.slug}`]?.ultima_at ?? "";
  const tocadas = secciones.filter((s) => ultimaAt(s) !== "");
  if (tocadas.length === 0) return secciones[0] ?? null;
  const ultima = tocadas.reduce((a, b) => (ultimaAt(b) > ultimaAt(a) ? b : a));
  return aprobada(modulo, ultima, avance) ? siguienteDe(modulo, secciones, avance, ultima.slug) : ultima;
}

const mejora = (aciertos: number, total: number, mejorAciertos: number, mejorTotal: number) =>
  mejorTotal === 0 || aciertos * mejorTotal > mejorAciertos * total;

/** Anota el resultado de una tanda. Aprueba la lección si llega al umbral y
 * la sección si con eso quedan aprobadas todas sus lecciones. Lo aprobado no
 * se pierde. */
export function registrarResultado(
  avance: Avance,
  seccion: string,
  leccion: string,
  lecciones: string[],
  aciertos: number,
  total: number,
  ahora: string
): { leccion: AvanceLeccion; seccion: AvanceSeccion } {
  const clave = `${seccion}/${leccion}`;
  const pl = avance.lecciones[clave] ?? {
    intentos: 0,
    mejor_aciertos: 0,
    mejor_total: 0,
    aprobada_at: null,
    ultima_at: ahora,
  };
  pl.intentos += 1;
  pl.ultima_at = ahora;
  if (mejora(aciertos, total, pl.mejor_aciertos, pl.mejor_total)) {
    pl.mejor_aciertos = aciertos;
    pl.mejor_total = total;
  }
  if (pl.aprobada_at === null && aciertos >= UMBRAL_APROBACION * total) pl.aprobada_at = ahora;
  avance.lecciones[clave] = pl;

  const ps = avance.secciones[seccion] ?? { aprobada_at: null, ultima_at: ahora };
  ps.ultima_at = ahora;
  const todas = lecciones.length > 0 && lecciones.every((l) => avance.lecciones[`${seccion}/${l}`]?.aprobada_at);
  if (ps.aprobada_at === null && todas) ps.aprobada_at = ahora;
  avance.secciones[seccion] = ps;

  return { leccion: pl, seccion: ps };
}

const antes = (a: string | null, b: string | null) => (a && b ? (a < b ? a : b) : (a ?? b));
const despues = (a: string, b: string) => (a > b ? a : b);

/** Junta dos avances sin perder ninguna aprobación ni mejor marca. */
export function combinar(actual: Avance, otro: Avance): Avance {
  const junto: Avance = { lecciones: { ...actual.lecciones }, secciones: { ...actual.secciones } };
  for (const [clave, b] of Object.entries(otro.lecciones)) {
    const a = junto.lecciones[clave];
    if (!a) {
      junto.lecciones[clave] = b;
      continue;
    }
    const marca = mejora(b.mejor_aciertos, b.mejor_total, a.mejor_aciertos, a.mejor_total) ? b : a;
    junto.lecciones[clave] = {
      intentos: Math.max(a.intentos, b.intentos),
      mejor_aciertos: marca.mejor_aciertos,
      mejor_total: marca.mejor_total,
      aprobada_at: antes(a.aprobada_at, b.aprobada_at),
      ultima_at: despues(a.ultima_at, b.ultima_at),
    };
  }
  for (const [clave, b] of Object.entries(otro.secciones)) {
    const a = junto.secciones[clave];
    junto.secciones[clave] = a
      ? { aprobada_at: antes(a.aprobada_at, b.aprobada_at), ultima_at: despues(a.ultima_at, b.ultima_at) }
      : b;
  }
  return junto;
}

const SLUG = "[a-z0-9][a-z0-9-]*";
const CLAVE_DE_LECCION = new RegExp(`^${SLUG}/${SLUG}/${SLUG}$`);
const CLAVE_DE_SECCION = new RegExp(`^${SLUG}/${SLUG}$`);

const esObjeto = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const esCuenta = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const esFecha = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));
const esFechaONada = (v: unknown) => v === null || esFecha(v);

/** `valor` como `Avance`, o `null` si no tiene esa forma. */
export function comoAvance(valor: unknown): Avance | null {
  if (!esObjeto(valor) || !esObjeto(valor.lecciones) || !esObjeto(valor.secciones)) return null;
  const lecciones = Object.entries(valor.lecciones).every(
    ([clave, p]) =>
      CLAVE_DE_LECCION.test(clave) &&
      esObjeto(p) &&
      esCuenta(p.intentos) &&
      esCuenta(p.mejor_aciertos) &&
      esCuenta(p.mejor_total) &&
      esFechaONada(p.aprobada_at) &&
      esFecha(p.ultima_at)
  );
  const secciones = Object.entries(valor.secciones).every(
    ([clave, p]) => CLAVE_DE_SECCION.test(clave) && esObjeto(p) && esFechaONada(p.aprobada_at) && esFecha(p.ultima_at)
  );
  return lecciones && secciones ? (valor as unknown as Avance) : null;
}
