/** El motor de ejercicios, el compilador y la revisión de todas las semillas. */

import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { compilar, compilarSeccion } from "../scripts/compilar-contenido.mjs";
import { construir, contextoDe, respuestaCortaDe, variantesDe } from "../scripts/motor.mjs";

const SEMILLAS = fileURLToPath(new URL("../semillas/", import.meta.url));
const toBe = (tipo: string, config = {}) => contextoDe({}, tipo, config);

describe("validador to_be", () => {
  it("calcula la respuesta del hueco y rechaza lo que no concuerda", () => {
    expect(construir({ frase: "They ___ here." }, toBe("hueco"))?.correcta).toBe("are");
    expect(construir({ frase: "She is a teacher." }, toBe("hueco"))).toMatchObject({
      frase: "She ___ a teacher.",
      correcta: "is",
    });
    expect(construir({ frase: "They is ___" }, toBe("hueco"))).toBeNull();
    expect(construir({ es: "Ella es alta", en: "She are tall" }, toBe("bloques"))).toBeNull();
  });

  it("pregunta la respuesta corta en afirmativo y en negativo", () => {
    const variantes = variantesDe({ pregunta: "Is he a student?" }, toBe("error", { modo: "respuesta_corta" }));
    expect(variantes.map((v) => v.correcta)).toEqual(["Yes, he is.", "No, he isn't."]);
    expect(respuestaCortaDe("Are you happy?")?.aceptadas).toEqual(["yes, i am", "yes i am"]);
  });

  it("no acepta caracteres que no sean latinos", () => {
    expect(construir({ es: "Ella es alta 高", en: "She is tall" }, toBe("bloques"))).toBeNull();
  });
});

describe("semillas", () => {
  it("todas pasan la revisión", async () => {
    const { problemas, secciones } = await compilar();
    expect(problemas).toEqual([]);
    expect(secciones.length).toBeGreaterThan(0);
  });

  it("nombres, órdenes y lecciones son coherentes en cada curso", () => {
    for (const modulo of readdirSync(SEMILLAS)) {
      const archivos = readdirSync(`${SEMILLAS}${modulo}`).sort();
      archivos.forEach((archivo, i) => {
        const { seccion } = JSON.parse(readFileSync(`${SEMILLAS}${modulo}/${archivo}`, "utf8"));
        expect(archivo).toBe(`${String(i + 1).padStart(2, "0")}-${seccion.slug}.json`);
        expect(seccion.orden, archivo).toBe(i + 1);
        expect(seccion.nombre_corto, archivo).toBe(`S${i + 1}`);
        expect(seccion.lecciones.map((l: { slug: string }) => l.slug)).toEqual(["hueco", "bloques", "error", "traduccion"]);
      });
    }
  });

  it("una fila mal escrita rechaza la sección y dice cuál", () => {
    const { problemas } = compilarSeccion({
      slug: "prueba",
      config: {},
      lecciones: [{ slug: "hueco", tipo: "hueco", orden: 1, titulo: "H", banco: [{ frase: "They is ___" }] }],
      explicacion: [],
    });
    expect(problemas).toEqual(['hueco: no pasa la revisión {"frase":"They is ___"}']);
  });
});
