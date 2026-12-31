/**
 * Las operaciones de la app, con los mismos nombres que tenía la API REST:
 * las pantallas no saben que no hay servidor.
 *
 * La sesión y el avance se guardan en el navegador. El avance y lo ya visto
 * llevan el id de la cuenta en la clave: dos cuentas en el mismo dispositivo
 * no se mezclan.
 */

import { abrirCuenta, normalizarCorreo } from "./cifrado";
import { ApiError, CLAVE_SESION, configuracion, guardar, leerGuardado, olvidar } from "./client";
import {
  avanceVacio,
  combinar,
  comoAvance,
  estadoDe,
  paraContinuar,
  registrarResultado,
  resumenDe,
  siguienteDe,
  type Avance,
} from "./progreso";
import type {
  EjerciciosResponse,
  IndicePublicado,
  LeccionVista,
  MeResponse,
  ModuloResumen,
  ResultadoGuardado,
  SeccionPublicada,
  SeccionVista,
} from "./types";

export const VISTOS_MAX = 60;

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

interface Sesion extends MeResponse {
  identificador: string;
}

const noEncontrado = () => new ApiError(404, "No encontrado");

function sesion(): Sesion {
  const s = leerGuardado(CLAVE_SESION) as Sesion | null;
  const vigente = s && configuracion().usuarios.cuentas.some((c) => c.identificador === s.identificador);
  if (!s || !vigente) {
    if (s) olvidar(CLAVE_SESION);
    throw new ApiError(401, "Tu sesión terminó. Vuelve a entrar.");
  }
  return s;
}

const claveDeAvance = (id: string) => `edu:${id}:avance`;
const claveDeVistos = (id: string, leccion: string) => `edu:${id}:vistos:${leccion}`;

const avanceDe = (id: string): Avance => comoAvance(leerGuardado(claveDeAvance(id))) ?? avanceVacio();

const indice = () => configuracion().leerJson("indice.json") as Promise<IndicePublicado>;

/** El módulo del índice y la sección publicada; 404 si alguno no existe. */
async function cargar(modulo: string, seccion: string) {
  const mod = (await indice()).modulos.find((m) => m.slug === modulo);
  if (!mod || !SLUG.test(seccion) || !mod.secciones.some((s) => s.slug === seccion)) throw noEncontrado();
  const sec = (await configuracion().leerJson(`${modulo}/${seccion}.json`)) as SeccionPublicada;
  return { mod, sec };
}

async function cargarLeccion(modulo: string, seccion: string, leccion: string) {
  const { mod, sec } = await cargar(modulo, seccion);
  const lec = sec.lecciones.find((l) => l.slug === leccion);
  if (!lec) throw noEncontrado();
  return { mod, sec, lec };
}

export const authApi = {
  async login(email: string, contrasena: string): Promise<{ ok: true }> {
    if (!globalThis.crypto?.subtle) throw new ApiError(0, "Para entrar, abre la página con https://.");
    const abierta = await abrirCuenta(configuracion().usuarios, email, contrasena);
    if (!abierta) throw new ApiError(401, "Correo o contraseña incorrectos.");
    const { cuenta, datos } = abierta;
    guardar(CLAVE_SESION, {
      id: cuenta.ref,
      identificador: cuenta.identificador,
      email: normalizarCorreo(datos.email),
      nombres: datos.nombres,
      apellidos: datos.apellidos,
    } satisfies Sesion);
    return { ok: true };
  },

  async me(): Promise<MeResponse> {
    const { id, email, nombres, apellidos } = sesion();
    return { id, email, nombres, apellidos };
  },

  async logout(): Promise<void> {
    olvidar(CLAVE_SESION);
  },
};

export const cursosApi = {
  async listar(): Promise<ModuloResumen[]> {
    const { id } = sesion();
    const { modulos } = await indice();
    const avance = avanceDe(id);
    return modulos.map((m) => {
      const secciones = m.secciones.map((s) => resumenDe(m.slug, s, avance));
      const practicadas = m.secciones
        .map((s) => avance.secciones[`${m.slug}/${s.slug}`]?.ultima_at)
        .filter((f): f is string => !!f)
        .sort();
      return {
        slug: m.slug,
        grupo: m.grupo,
        titulo: m.titulo,
        secciones,
        aprobadas: secciones.filter((s) => s.estado === "aprobada").length,
        continuar: paraContinuar(m.slug, m.secciones, avance)?.slug ?? null,
        ultima_actividad: practicadas[practicadas.length - 1] ?? null,
      };
    });
  },

  async seccion(modulo: string, seccion: string): Promise<SeccionVista> {
    const { id } = sesion();
    const { mod, sec } = await cargar(modulo, seccion);
    const avance = avanceDe(id);
    const lecciones: LeccionVista[] = sec.lecciones.map((l) => {
      const p = avance.lecciones[`${modulo}/${seccion}/${l.slug}`];
      return {
        slug: l.slug,
        tipo: l.tipo,
        titulo: l.titulo,
        regla: l.regla,
        aprobada: !!p?.aprobada_at,
        mejor_aciertos: p?.mejor_total ? p.mejor_aciertos : null,
        mejor_total: p?.mejor_total || null,
      };
    });
    const siguiente = siguienteDe(modulo, mod.secciones, avance, seccion);
    return {
      modulo: mod.slug,
      modulo_titulo: mod.titulo,
      slug: sec.slug,
      nombre_corto: sec.nombre_corto,
      titulo: sec.titulo,
      descripcion: sec.descripcion,
      lecciones,
      explicacion: sec.explicacion,
      estado: estadoDe(avance.secciones[`${modulo}/${seccion}`]),
      siguiente: siguiente && siguiente.slug !== seccion ? resumenDe(modulo, siguiente, avance) : null,
    };
  },
};

const alAzar = <T>(lista: readonly T[]) => lista[Math.floor(Math.random() * lista.length)];

function muestra<T>(lista: readonly T[], n: number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, n);
}

export const practicaApi = {
  /** Una tanda de la lección, sin repetir lo visto hasta agotar el banco. */
  async generar<T>(modulo: string, seccion: string, leccion: string): Promise<EjerciciosResponse<T>> {
    const { id } = sesion();
    const { lec } = await cargarLeccion(modulo, seccion, leccion);
    const clave = claveDeVistos(id, `${modulo}/${seccion}/${leccion}`);
    const guardados = leerGuardado(clave);
    const vistos: string[] = Array.isArray(guardados) ? guardados : [];

    const cierre = lec.cierres.length > 0 ? alAzar(lec.cierres) : null;
    const n = Math.max(1, lec.cantidad - (cierre ? 1 : 0));
    const nuevos = lec.ejercicios.filter((e) => !vistos.includes(e.clave));
    const elegidos = muestra(nuevos.length > 0 ? nuevos : lec.ejercicios, n);
    if (elegidos.length > 0) {
      guardar(clave, [...elegidos.map((e) => e.clave).reverse(), ...vistos].slice(0, VISTOS_MAX));
    }

    const ejercicios = elegidos.map((e) => alAzar(e.variantes) as T);
    if (cierre) ejercicios.push(cierre as T);
    return { modulo, seccion, leccion, ejercicios };
  },

  /** Cuántos ejercicios de la tanda acertó al primer intento. */
  async resultado(
    modulo: string,
    seccion: string,
    leccion: string,
    aciertos: number,
    total: number
  ): Promise<ResultadoGuardado> {
    const { id } = sesion();
    const { mod, sec, lec } = await cargarLeccion(modulo, seccion, leccion);
    const enRango = Number.isInteger(aciertos) && Number.isInteger(total) && aciertos >= 0 && aciertos <= total;
    if (!enRango || total < 1 || total > lec.cantidad) throw new ApiError(422, "La lección no tiene tantos ejercicios.");

    const avance = avanceDe(id);
    const anotado = registrarResultado(
      avance,
      `${modulo}/${seccion}`,
      leccion,
      sec.lecciones.map((l) => l.slug),
      aciertos,
      total,
      new Date().toISOString()
    );
    guardar(claveDeAvance(id), avance);

    const siguiente = siguienteDe(modulo, mod.secciones, avance, seccion);
    return {
      leccion_aprobada: anotado.leccion.aprobada_at !== null,
      seccion_aprobada: anotado.seccion.aprobada_at !== null,
      mejor_aciertos: anotado.leccion.mejor_aciertos,
      mejor_total: anotado.leccion.mejor_total,
      siguiente: siguiente && siguiente.slug !== seccion ? resumenDe(modulo, siguiente, avance) : null,
    };
  },
};

export interface Respaldo {
  aplicacion: "titivox-edu";
  version: 1;
  exportado_at: string;
  avance: Avance;
}

/** El avance como archivo, para pasarlo a otro dispositivo. */
export const respaldoApi = {
  exportar(): Respaldo {
    const { id } = sesion();
    return { aplicacion: "titivox-edu", version: 1, exportado_at: new Date().toISOString(), avance: avanceDe(id) };
  },

  /** Suma el respaldo a lo que ya hay. Devuelve cuántas lecciones traía. */
  restaurar(texto: string): number {
    const { id } = sesion();
    let leido: Partial<Respaldo> | null = null;
    try {
      leido = JSON.parse(texto) as Partial<Respaldo>;
    } catch {
      leido = null;
    }
    const avance = leido?.aplicacion === "titivox-edu" && leido.version === 1 ? comoAvance(leido.avance) : null;
    if (!avance) throw new ApiError(422, "Ese archivo no es un respaldo de avance de Titivox Edu.");
    guardar(claveDeAvance(id), combinar(avanceDe(id), avance));
    return Object.keys(avance.lecciones).length;
  },
};
