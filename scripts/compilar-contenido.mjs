/**
 * Convierte las semillas (`semillas/<módulo>/NN-slug.json`, una sección por
 * archivo) en lo que descarga la app: `apps/web/public/datos/indice.json` y
 * un archivo por sección con sus ejercicios ya construidos.
 *
 * No publica nada inválido: si una fila del banco no pasa `construir`, un
 * bloque no tiene la forma de su tipo o los nombres no cuadran, falla y dice
 * qué. Los prompts y el `config` de las semillas no salen.
 */

import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { TIPOS, VALIDADORES, claveDe, contextoDe, respuestaCortaDe, variantesDe } from "./motor.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SEMILLAS = path.join(RAIZ, "semillas");
const SALIDA = path.join(RAIZ, "apps", "web", "public", "datos");
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

const texto = (v) => typeof v === "string";
const lista = (v, cadaUno) => Array.isArray(v) && v.length > 0 && v.every(cadaUno);
const objeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const soloClaves = (v, claves) => objeto(v) && Object.keys(v).every((k) => claves.includes(k));
const opcional = (v) => v === undefined || v === null || texto(v);

const FORMA_DE_BLOQUE = {
  texto: (c) => soloClaves(c, ["parrafos"]) && lista(c.parrafos, texto),
  lista: (c) => soloClaves(c, ["items"]) && lista(c.items, texto),
  tarjeta: (c) => soloClaves(c, ["lineas"]) && lista(c.lineas, (l) => objeto(l) && texto(l.etiqueta) && texto(l.texto)),
  ejemplos: (c) =>
    soloClaves(c, ["items", "nota"]) && opcional(c.nota) && lista(c.items, (e) => objeto(e) && texto(e.en) && texto(e.es)),
  trampa: (c) =>
    soloClaves(c, ["texto", "pares"]) &&
    texto(c.texto) &&
    lista(c.pares, (p) => objeto(p) && opcional(p.es) && texto(p.mal) && texto(p.bien)),
};

const porOrden = (a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo);

/** Una sección lista para publicar, o las razones por las que no se puede. */
export function compilarSeccion(seccion) {
  const problemas = [];
  const config = seccion.config ?? {};
  if (!SLUG.test(seccion.slug)) problemas.push(`slug de sección inválido: ${seccion.slug}`);
  if (!VALIDADORES.includes(config.validador ?? "to_be")) problemas.push(`validador desconocido: ${config.validador}`);

  const bancos = new Map(seccion.lecciones.map((l) => [l.slug, l.banco]));
  if (bancos.size !== seccion.lecciones.length) problemas.push("hay lecciones con el mismo slug");

  const lecciones = [...seccion.lecciones].sort(porOrden).map((leccion) => {
    if (!SLUG.test(leccion.slug)) problemas.push(`slug de lección inválido: ${leccion.slug}`);
    if (!TIPOS.includes(leccion.tipo)) {
      problemas.push(`${leccion.slug}: tipo desconocido ${leccion.tipo}`);
      return null;
    }
    const ctx = contextoDe(config, leccion.tipo, leccion.config);
    const ejercicios = [];
    const vistas = new Set();
    for (const fila of leccion.banco) {
      const huella = JSON.stringify(Object.entries(fila).sort(([a], [b]) => a.localeCompare(b)));
      if (vistas.has(huella)) continue;
      vistas.add(huella);
      const variantes = variantesDe(fila, ctx);
      if (variantes.length === 0) problemas.push(`${leccion.slug}: no pasa la revisión ${JSON.stringify(fila)}`);
      else ejercicios.push({ clave: claveDe(variantes[0], ctx), variantes });
    }
    const hermana = leccion.config?.respuesta_corta_de;
    const cierres = (bancos.get(hermana) ?? [])
      .map((c) => (texto(c.pregunta) ? respuestaCortaDe(c.pregunta) : null))
      .filter(Boolean);
    return {
      slug: leccion.slug,
      tipo: leccion.tipo,
      titulo: leccion.titulo,
      regla: leccion.regla ?? "",
      cantidad: leccion.cantidad ?? 3,
      ejercicios,
      cierres,
    };
  });

  const explicacion = [...seccion.explicacion].sort((a, b) => a.orden - b.orden).map((bloque) => {
    const forma = FORMA_DE_BLOQUE[bloque.tipo];
    if (!forma) problemas.push(`bloque «${bloque.titulo}»: tipo desconocido ${bloque.tipo}`);
    else if (!forma(bloque.contenido)) problemas.push(`bloque «${bloque.titulo}»: contenido mal formado`);
    return { tipo: bloque.tipo, titulo: bloque.titulo, contenido: bloque.contenido };
  });

  return {
    problemas,
    compilada: {
      slug: seccion.slug,
      nombre_corto: seccion.nombre_corto,
      titulo: seccion.titulo,
      descripcion: seccion.descripcion ?? "",
      lecciones,
      explicacion,
    },
  };
}

/** Lee todas las semillas. Devuelve el índice, las secciones y los problemas. */
export async function compilar(semillas = SEMILLAS) {
  const problemas = [];
  const modulos = new Map();
  const secciones = [];

  for (const carpeta of (await readdir(semillas, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!carpeta.isDirectory()) {
      problemas.push(`${carpeta.name}: toda semilla va en la carpeta de su módulo`);
      continue;
    }
    const archivos = (await readdir(path.join(semillas, carpeta.name))).filter((a) => a.endsWith(".json")).sort();
    for (const archivo of archivos) {
      const donde = `${carpeta.name}/${archivo}`;
      let datos;
      try {
        datos = JSON.parse(await readFile(path.join(semillas, carpeta.name, archivo), "utf8"));
        const { seccion } = datos;
        if (datos.modulo !== carpeta.name || !SLUG.test(datos.modulo)) {
          problemas.push(`${donde}: el módulo "${datos.modulo}" no coincide con su carpeta`);
          continue;
        }
        const resultado = compilarSeccion(seccion);
        problemas.push(...resultado.problemas.map((p) => `${donde}: ${p}`));

        if (!modulos.has(datos.modulo)) {
          const info = datos.modulo_info;
          modulos.set(datos.modulo, {
            slug: datos.modulo,
            grupo: info.grupo,
            titulo: info.titulo,
            orden: info.orden ?? 0,
            secciones: [],
          });
        }
        const modulo = modulos.get(datos.modulo);
        if (modulo.secciones.some((s) => s.slug === seccion.slug)) problemas.push(`${donde}: slug de sección repetido`);
        modulo.secciones.push({ ...resultado.compilada, orden: seccion.orden });
        secciones.push({ modulo: datos.modulo, seccion: resultado.compilada });
      } catch (e) {
        problemas.push(`${donde}: ${e.message}`);
      }
    }
  }

  const indice = {
    modulos: [...modulos.values()].sort(porOrden).map((m) => ({
      slug: m.slug,
      grupo: m.grupo,
      titulo: m.titulo,
      secciones: m.secciones.sort(porOrden).map((s) => ({
        slug: s.slug,
        nombre_corto: s.nombre_corto,
        titulo: s.titulo,
        descripcion: s.descripcion,
      })),
    })),
  };
  return { indice, secciones, problemas };
}

async function principal() {
  const { indice, secciones, problemas } = await compilar();
  if (problemas.length > 0) {
    console.error(`Contenido inválido (${problemas.length}):\n  ${problemas.join("\n  ")}`);
    process.exit(1);
  }
  await rm(SALIDA, { recursive: true, force: true });
  await mkdir(SALIDA, { recursive: true });
  await writeFile(path.join(SALIDA, "indice.json"), JSON.stringify(indice));
  for (const { modulo, seccion } of secciones) {
    await mkdir(path.join(SALIDA, modulo), { recursive: true });
    await writeFile(path.join(SALIDA, modulo, `${seccion.slug}.json`), JSON.stringify(seccion));
  }
  const ejercicios = secciones.reduce(
    (n, { seccion }) => n + seccion.lecciones.reduce((m, l) => m + l.ejercicios.length, 0),
    0
  );
  console.log(`Contenido: ${indice.modulos.length} cursos, ${secciones.length} secciones, ${ejercicios} ejercicios.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await principal();
