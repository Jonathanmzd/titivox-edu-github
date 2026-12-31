/**
 * Cifrado de las cuentas de `usuarios.json`, igual para la app (que las abre)
 * y para `npm run usuario` (que las crea).
 *
 * El archivo es público, así que no lleva correos, nombres ni contraseñas:
 * de la contraseña y el correo salen el `identificador` con que se busca la
 * cuenta y la clave AES-GCM que abre sus datos. `ref` sale sólo del correo:
 * es lo que permite cambiar la contraseña sin perder el avance.
 *
 * Node lo importa directamente, así que sólo usa sintaxis de TypeScript que
 * se puede borrar (nada de `enum` ni propiedades en el constructor).
 */

export const ITERACIONES = 600_000;

export interface CuentaCifrada {
  ref: string;
  identificador: string;
  iv: string;
  datos: string;
}

export interface RegistroDeCuentas {
  cuentas: CuentaCifrada[];
}

export interface DatosDeCuenta {
  email: string;
  nombres: string;
  apellidos: string;
}

const codificar = (texto: string) => new TextEncoder().encode(texto);
const aHex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join("");
const aBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const deBase64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

export const normalizarCorreo = (correo: string) => correo.trim().toLowerCase();

async function derivarLento(secreto: string, sal: string): Promise<ArrayBuffer> {
  const base = await crypto.subtle.importKey("raw", codificar(secreto), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: codificar(sal), iterations: ITERACIONES },
    base,
    256
  );
}

/** El id estable de la cuenta: depende sólo del correo. */
export async function refDeCorreo(correo: string): Promise<string> {
  return aHex(await derivarLento(normalizarCorreo(correo), "titivox-edu:ref")).slice(0, 32);
}

/** El identificador y la clave que salen de un correo y su contraseña. */
export async function llavesDe(correo: string, contrasena: string) {
  const maestra = await derivarLento(contrasena, `titivox-edu:clave:${normalizarCorreo(correo)}`);
  const base = await crypto.subtle.importKey("raw", maestra, "HKDF", false, ["deriveBits", "deriveKey"]);
  const para = (info: string) => ({ name: "HKDF", hash: "SHA-256", salt: codificar("titivox-edu"), info: codificar(info) });
  const identificador = aHex(await crypto.subtle.deriveBits(para("identificador"), base, 256));
  const clave = await crypto.subtle.deriveKey(para("datos"), base, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  return { identificador, clave };
}

export async function cifrarCuenta(datos: DatosDeCuenta, contrasena: string): Promise<CuentaCifrada> {
  const email = normalizarCorreo(datos.email);
  const { identificador, clave } = await llavesDe(email, contrasena);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, clave, codificar(JSON.stringify({ ...datos, email })));
  return { ref: await refDeCorreo(email), identificador, iv: aBase64(iv), datos: aBase64(new Uint8Array(cifrado)) };
}

/** La cuenta de ese correo y contraseña, o `null` si no hay ninguna. */
export async function abrirCuenta(
  registro: RegistroDeCuentas,
  correo: string,
  contrasena: string
): Promise<{ cuenta: CuentaCifrada; datos: DatosDeCuenta } | null> {
  const { identificador, clave } = await llavesDe(correo, contrasena);
  const cuenta = registro.cuentas.find((c) => c.identificador === identificador);
  if (!cuenta) return null;
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deBase64(cuenta.iv) }, clave, deBase64(cuenta.datos));
  return { cuenta, datos: JSON.parse(new TextDecoder().decode(claro)) as DatosDeCuenta };
}
