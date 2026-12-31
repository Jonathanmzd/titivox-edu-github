/** Entrar, practicar, el avance y su respaldo, sobre el contenido real. */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ApiError,
  authApi,
  cifrarCuenta,
  configurarApi,
  cursosApi,
  practicaApi,
  respaldoApi,
  type CuentaCifrada,
} from "../packages/api/src";
import { compilar } from "../scripts/compilar-contenido.mjs";

const A1 = "a1-elementary";
const S1 = "verbo-to-be";
const S2 = "usos-del-verbo";
const LECCIONES_S1: [string, number][] = [["hueco", 3], ["bloques", 2], ["error", 2], ["traduccion", 3]];
const CLAVE = "una-clave-larga-1";

const datos = new Map<string, unknown>();
const guardado = new Map<string, string>();
const almacen = {
  getItem: (k: string) => guardado.get(k) ?? null,
  setItem: (k: string, v: string) => void guardado.set(k, v),
  removeItem: (k: string) => void guardado.delete(k),
};
let ana: CuentaCifrada;
let beto: CuentaCifrada;

function configurar(cuentas: CuentaCifrada[]) {
  configurarApi({
    usuarios: { cuentas },
    almacen,
    leerJson: async (ruta) => {
      if (!datos.has(ruta)) throw new ApiError(404, "No encontrado");
      return datos.get(ruta);
    },
  });
}

beforeAll(async () => {
  const { indice, secciones } = await compilar();
  datos.set("indice.json", indice);
  for (const { modulo, seccion } of secciones) datos.set(`${modulo}/${seccion.slug}.json`, seccion);
  ana = await cifrarCuenta({ email: "ana@prueba.titivox.com", nombres: "Ana", apellidos: "Ruiz" }, CLAVE);
  beto = await cifrarCuenta({ email: "beto@prueba.titivox.com", nombres: "Beto", apellidos: "Paz" }, CLAVE);
});

beforeEach(() => {
  guardado.clear();
  configurar([ana, beto]);
});

const entrar = (nombre = "ana") => authApi.login(`${nombre}@prueba.titivox.com`, CLAVE);
const modulo = async () => (await cursosApi.listar()).find((m) => m.slug === A1)!;
const estado = async (slug: string) => (await modulo()).secciones.find((s) => s.slug === slug)!.estado;
const resultado = (leccion: string, aciertos: number, total: number, seccion = S1) =>
  practicaApi.resultado(A1, seccion, leccion, aciertos, total);

async function aprobarS1() {
  let ultimo;
  for (const [leccion, total] of LECCIONES_S1) ultimo = await resultado(leccion, total, total);
  return ultimo!;
}

describe("acceso", () => {
  it("entra con correo y contraseña, sin importar mayúsculas en el correo", async () => {
    await authApi.login("  ANA@prueba.titivox.com ", CLAVE);
    expect(await authApi.me()).toMatchObject({ email: "ana@prueba.titivox.com", nombres: "Ana" });
  });

  it("dice lo mismo con correo desconocido y con contraseña mala", async () => {
    const mensaje = { status: 401, detail: "Correo o contraseña incorrectos." };
    await expect(authApi.login("ana@prueba.titivox.com", "otra-clave-larga")).rejects.toMatchObject(mensaje);
    await expect(authApi.login("nadie@prueba.titivox.com", CLAVE)).rejects.toMatchObject(mensaje);
  });

  it("sin sesión no hay cursos, y quitar la cuenta la cierra", async () => {
    await expect(cursosApi.listar()).rejects.toMatchObject({ status: 401 });
    await entrar();
    configurar([beto]);
    await expect(authApi.me()).rejects.toMatchObject({ status: 401 });
  });

  it("el archivo de cuentas no deja ver correos ni nombres", () => {
    expect(JSON.stringify([ana, beto]).toLowerCase()).not.toMatch(/prueba|ana@|ruiz/);
  });
});

describe("práctica", () => {
  it("entrega los ejercicios de cada tipo de lección", async () => {
    await entrar();
    for (const [leccion, total] of LECCIONES_S1) {
      const { ejercicios } = await practicaApi.generar(A1, S1, leccion);
      expect(ejercicios, leccion).toHaveLength(total);
    }
  });

  it("no repite hasta agotar el banco", async () => {
    await entrar();
    const vistos: string[] = [];
    for (let i = 0; i < 8; i++) {
      const { ejercicios } = await practicaApi.generar<{ frase: string }>(A1, S1, "hueco");
      vistos.push(...ejercicios.map((e) => e.frase));
    }
    expect(new Set(vistos).size).toBe(vistos.length);
  });

  it("responde 404 a lo que no existe", async () => {
    await entrar();
    await expect(cursosApi.seccion(A1, "no-existe")).rejects.toMatchObject({ status: 404 });
    await expect(practicaApi.generar(A1, S1, "no-existe")).rejects.toMatchObject({ status: 404 });
    await expect(resultado("hueco", 4, 4)).rejects.toMatchObject({ status: 422 });
  });
});

describe("progreso", () => {
  it("sin practicar todo está sin empezar y se continúa por la primera", async () => {
    await entrar();
    const m = await modulo();
    expect([m.aprobadas, m.continuar, m.ultima_actividad]).toEqual([0, S1, null]);
    expect(new Set(m.secciones.map((s) => s.estado))).toEqual(new Set(["sin_empezar"]));
  });

  it("aprobar todas las lecciones aprueba la sección", async () => {
    await entrar();
    expect(await resultado("hueco", 3, 3)).toMatchObject({ leccion_aprobada: true, seccion_aprobada: false });
    const ultimo = await aprobarS1();
    expect(ultimo.seccion_aprobada).toBe(true);
    expect(ultimo.siguiente?.slug).toBe(S2);
    const m = await modulo();
    expect([await estado(S1), m.aprobadas, m.continuar]).toEqual(["aprobada", 1, S2]);
    const seccion = await cursosApi.seccion(A1, S1);
    expect(seccion.siguiente?.slug).toBe(S2);
    expect(seccion.lecciones.every((l) => l.aprobada)).toBe(true);
  });

  it("bajo el umbral no aprueba y queda en curso", async () => {
    await entrar();
    expect(await resultado("hueco", 1, 3)).toMatchObject({ leccion_aprobada: false, mejor_aciertos: 1, mejor_total: 3 });
    const m = await modulo();
    expect([await estado(S1), m.continuar]).toEqual(["en_curso", S1]);
    expect(m.ultima_actividad).not.toBeNull();
  });

  it("lo aprobado no se pierde al repetir peor", async () => {
    await entrar();
    await resultado("hueco", 3, 3);
    expect(await resultado("hueco", 0, 3)).toMatchObject({ leccion_aprobada: true, mejor_aciertos: 3, mejor_total: 3 });
  });

  it("dos cuentas en el mismo navegador no se mezclan", async () => {
    await entrar("ana");
    await aprobarS1();
    await entrar("beto");
    expect([await estado(S1), (await modulo()).aprobadas]).toEqual(["sin_empezar", 0]);
    await entrar("ana");
    expect(await estado(S1)).toBe("aprobada");
  });

  it("cambiar la contraseña conserva el avance", async () => {
    await entrar();
    await aprobarS1();
    const nueva = await cifrarCuenta({ email: "ana@prueba.titivox.com", nombres: "Ana", apellidos: "Ruiz" }, "otra-clave-larga");
    configurar([nueva, beto]);
    await expect(authApi.me()).rejects.toMatchObject({ status: 401 });
    await authApi.login("ana@prueba.titivox.com", "otra-clave-larga");
    expect(await estado(S1)).toBe("aprobada");
  });
});

describe("respaldo", () => {
  it("lleva el avance a otro dispositivo y suma sin quitar", async () => {
    await entrar();
    await aprobarS1();
    const archivo = JSON.stringify(respaldoApi.exportar());

    guardado.clear();
    await entrar();
    await resultado("hueco", 3, 3, S2);
    expect(respaldoApi.restaurar(archivo)).toBe(4);
    expect(await estado(S1)).toBe("aprobada");
    expect(await estado(S2)).toBe("en_curso");
  });

  it("rechaza lo que no es un respaldo y no toca el avance", async () => {
    await entrar();
    await resultado("hueco", 3, 3);
    const malos = [
      "no es json",
      "{}",
      '{"aplicacion":"titivox-edu","version":1,"avance":{"lecciones":{"__proto__":{}},"secciones":{}}}',
    ];
    for (const malo of malos) expect(() => respaldoApi.restaurar(malo)).toThrow(ApiError);
    expect(await estado(S1)).toBe("en_curso");
  });
});
