/**
 * Las cuentas de `usuarios.json`.
 *
 *   npm run usuario -- agregar          crea una cuenta o la vuelve a escribir
 *   npm run usuario -- clave            cambia la contraseña (conserva el avance)
 *   npm run usuario -- quitar           borra la cuenta
 *
 * Pregunta lo que falte. `--correo`, `--nombres`, `--apellidos` y `--generar`
 * (contraseña al azar) evitan las preguntas. La contraseña nunca va como
 * argumento: quedaría en el historial de la terminal.
 */

import { randomInt } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { cifrarCuenta, normalizarCorreo, refDeCorreo } from "../packages/api/src/cifrado.ts";

const ARCHIVO = fileURLToPath(new URL("../usuarios.json", import.meta.url));
const MINIMO = 10;
const ALFABETO = "abcdefghjkmnpqrstuvwxyz23456789";

let oculto = false;
const salida = new Writable({
  write(trozo, codificacion, listo) {
    if (!oculto) process.stdout.write(trozo, codificacion);
    listo();
  },
});
const terminal = createInterface({ input: process.stdin, output: salida, terminal: process.stdin.isTTY });

async function preguntar(texto) {
  return (await terminal.question(`${texto}: `)).trim();
}

async function preguntarOculto(texto) {
  process.stdout.write(`${texto}: `);
  oculto = true;
  try {
    return await terminal.question("");
  } finally {
    oculto = false;
    process.stdout.write("\n");
  }
}

const generar = () =>
  Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("")).join("-");

async function pedirContrasena(correo, generarla) {
  const escrita = generarla ? "" : await preguntarOculto("Contraseña (Enter para generar una)");
  if (!escrita) return { contrasena: generar(), generada: true };
  if (escrita.length < MINIMO) throw new Error(`La contraseña tiene que tener al menos ${MINIMO} caracteres.`);
  if (escrita.trim().toLowerCase() === correo) throw new Error("La contraseña no puede ser igual al correo.");
  if ((await preguntarOculto("Repítela")) !== escrita) throw new Error("Las contraseñas no coinciden.");
  return { contrasena: escrita, generada: false };
}

async function principal() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      correo: { type: "string" },
      nombres: { type: "string" },
      apellidos: { type: "string" },
      generar: { type: "boolean", default: false },
    },
  });
  const accion = positionals[0];
  if (!["agregar", "clave", "quitar"].includes(accion)) {
    throw new Error("Uso: npm run usuario -- agregar | clave | quitar");
  }

  const registro = JSON.parse(await readFile(ARCHIVO, "utf8"));
  const correo = normalizarCorreo(values.correo ?? (await preguntar("Correo")));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error("El correo no es válido.");
  const ref = await refDeCorreo(correo);
  const existe = registro.cuentas.some((c) => c.ref === ref);
  if (accion !== "agregar" && !existe) throw new Error(`No hay ninguna cuenta con ${correo}.`);
  registro.cuentas = registro.cuentas.filter((c) => c.ref !== ref);

  let entregar = "";
  if (accion !== "quitar") {
    const nombres = values.nombres ?? (await preguntar("Nombres"));
    const apellidos = values.apellidos ?? (await preguntar("Apellidos"));
    if (!nombres) throw new Error("Los nombres son obligatorios.");
    const { contrasena, generada } = await pedirContrasena(correo, values.generar);
    registro.cuentas.push(await cifrarCuenta({ email: correo, nombres, apellidos }, contrasena));
    registro.cuentas.sort((a, b) => a.ref.localeCompare(b.ref));
    if (generada) entregar = `\nContraseña de ${correo}: ${contrasena}\nAnótala: no se vuelve a mostrar.`;
  }

  await writeFile(ARCHIVO, `${JSON.stringify(registro, null, 2)}\n`);
  const hecho = accion === "quitar" ? "borrada" : existe ? "actualizada" : "creada";
  console.log(`Cuenta ${hecho}. Publica el cambio con: git commit -am "cuentas" && git push${entregar}`);
}

try {
  await principal();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  terminal.close();
}
