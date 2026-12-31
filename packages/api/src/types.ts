/** Los tipos que reciben las pantallas y la forma del contenido publicado. */

export interface MeResponse {
  id: string;
  email: string;
  nombres: string;
  apellidos: string;
}

/** Ejercicios de una tanda de la lección. */
export interface EjerciciosResponse<T> {
  modulo: string;
  seccion: string;
  leccion: string;
  ejercicios: T[];
}

/** El avance del estudiante en una sección. */
export type EstadoSeccion = "sin_empezar" | "en_curso" | "aprobada";

export interface SeccionResumen {
  slug: string;
  nombre_corto: string;
  titulo: string;
  descripcion: string;
  estado: EstadoSeccion;
}

export interface ModuloResumen {
  slug: string;
  grupo: string;
  titulo: string;
  secciones: SeccionResumen[];
  aprobadas: number;
  /** La sección recomendada para seguir; `null` si ya aprobó todas. */
  continuar: string | null;
  /** Cuándo practicó por última vez en el módulo (ISO); `null` si nunca. */
  ultima_actividad: string | null;
}

export type TipoLeccion = "hueco" | "bloques" | "error" | "traduccion";

export interface LeccionVista {
  slug: string;
  tipo: TipoLeccion;
  titulo: string;
  regla: string;
  aprobada: boolean;
  mejor_aciertos: number | null;
  mejor_total: number | null;
}

/** `contenido` depende del `tipo`: texto, lista, tarjeta, ejemplos o trampa. */
export interface BloqueVista {
  tipo: "texto" | "lista" | "tarjeta" | "ejemplos" | "trampa";
  titulo: string;
  contenido: Record<string, unknown>;
}

export interface SeccionVista {
  modulo: string;
  modulo_titulo: string;
  slug: string;
  nombre_corto: string;
  titulo: string;
  descripcion: string;
  lecciones: LeccionVista[];
  explicacion: BloqueVista[];
  estado: EstadoSeccion;
  /** La siguiente sección sin aprobar, para el botón "Siguiente". */
  siguiente: SeccionResumen | null;
}

export interface ResultadoGuardado {
  leccion_aprobada: boolean;
  seccion_aprobada: boolean;
  mejor_aciertos: number;
  mejor_total: number;
  siguiente: SeccionResumen | null;
}

/** `datos/indice.json`: el menú de cursos, sin lecciones. */
export interface IndicePublicado {
  modulos: {
    slug: string;
    grupo: string;
    titulo: string;
    secciones: Omit<SeccionResumen, "estado">[];
  }[];
}

export interface LeccionPublicada {
  slug: string;
  tipo: TipoLeccion;
  titulo: string;
  regla: string;
  cantidad: number;
  /** Cada fila del banco, con las formas en que puede salir. */
  ejercicios: { clave: string; variantes: unknown[] }[];
  /** Ejercicios que pueden cerrar la tanda ("Responde X afirmativamente"). */
  cierres: unknown[];
}

/** `datos/<módulo>/<sección>.json`. */
export interface SeccionPublicada {
  slug: string;
  nombre_corto: string;
  titulo: string;
  descripcion: string;
  lecciones: LeccionPublicada[];
  explicacion: BloqueVista[];
}
