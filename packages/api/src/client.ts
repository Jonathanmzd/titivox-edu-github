/**
 * Lo que la app usa en vez de un servidor: las cuentas que vienen en
 * `usuarios.json`, el lector del contenido publicado y el almacenamiento del
 * navegador, donde viven la sesión y el avance.
 */

import type { RegistroDeCuentas } from "./cifrado";

export type Almacen = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface ConfiguracionApi {
  usuarios: RegistroDeCuentas;
  /** Lee un JSON publicado, con la ruta relativa a `datos/`. */
  leerJson: (ruta: string) => Promise<unknown>;
  /** Por defecto, `localStorage`. */
  almacen?: Almacen;
}

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown) {
    super(typeof detail === "string" ? detail : JSON.stringify(detail));
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

/** Dónde queda guardado quién entró. */
export const CLAVE_SESION = "edu:sesion";

let config: ConfiguracionApi | null = null;

export function configurarApi(c: ConfiguracionApi): void {
  config = c;
}

export function configuracion(): ConfiguracionApi {
  if (!config) throw new Error("configurarApi() no se llamó todavía");
  return config;
}

const almacen = (): Almacen => configuracion().almacen ?? localStorage;

/** El valor guardado en `clave`, o `null` si no está o no se puede leer. */
export function leerGuardado(clave: string): unknown {
  try {
    return JSON.parse(almacen().getItem(clave) ?? "null");
  } catch {
    return null;
  }
}

export function guardar(clave: string, valor: unknown): void {
  try {
    almacen().setItem(clave, JSON.stringify(valor));
  } catch {
    throw new ApiError(0, "Este navegador no deja guardar datos.");
  }
}

export function olvidar(clave: string): void {
  try {
    almacen().removeItem(clave);
  } catch {
    return;
  }
}

/** El lector de los JSON publicados junto a la app, bajo `base`. */
export function lectorHttp(base: string): ConfiguracionApi["leerJson"] {
  return async (ruta) => {
    let respuesta: Response;
    try {
      respuesta = await fetch(`${base}${ruta}`);
    } catch {
      throw new ApiError(0, "No se pudo conectar. Revisa tu conexión.");
    }
    if (!respuesta.ok) throw new ApiError(respuesta.status, "No encontrado");
    try {
      return await respuesta.json();
    } catch {
      throw new ApiError(404, "No encontrado");
    }
  };
}
