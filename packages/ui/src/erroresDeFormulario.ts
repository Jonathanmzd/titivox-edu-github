/**
 * Los errores de la API convertidos en un mensaje por campo, para mostrarlos
 * debajo del control que los causó.
 */

/**
 * Traduce los errores de Pydantic al idioma de la aplicación.
 *
 * El backend valida en inglés ("String should have at least 3 characters") y
 * ese texto se le muestra tal cual a quien llena el formulario. Se traduce por
 * el CÓDIGO del error, no por el texto, que es lo único estable entre
 * versiones de Pydantic. Lo que no esté acá cae en el mensaje original: es
 * preferible un error en inglés a ninguno.
 */
function enEspanol(item: { type?: string; msg: string; ctx?: Record<string, unknown> }): string {
  const minimo = item.ctx?.min_length;
  const maximo = item.ctx?.max_length;

  switch (item.type) {
    case "missing":
      return "Este campo es obligatorio";
    case "string_too_short":
      return minimo === 1
        ? "Este campo es obligatorio"
        : `Tiene que tener al menos ${minimo} caracteres`;
    case "string_too_long":
      return `No puede pasar de ${maximo} caracteres`;
    case "value_error":
      return item.msg.startsWith("value is not a valid email address")
        ? "El correo no es válido"
        : item.msg.replace(/^Value error,\s*/, "");
    case "int_parsing":
    case "float_parsing":
    case "decimal_parsing":
      return "Tiene que ser un número";
    case "decimal_max_places":
      return "Como mucho dos decimales";
    case "decimal_max_digits":
    case "decimal_whole_digits":
      return "El número es demasiado grande";
    case "greater_than_equal":
      return `Tiene que ser ${item.ctx?.ge} o más`;
    case "less_than_equal":
      return `No puede pasar de ${item.ctx?.le}`;
    default:
      return item.msg;
  }
}

/**
 * Mapea un error del backend a mensajes por campo: "el correo ya
 * está registrado" aparece bajo el campo correo, no en un aviso genérico.
 *
 * Acepta las dos formas en que puede llegar, porque `ApiError` guarda el
 * **cuerpo entero** de la respuesta:
 *
 *   {"detail": [{loc: ["body", "nit"], msg: "..."}]}   422 de validación
 *   {"detail": "ese correo ya existe"}                 409, 404, 403…
 *
 * Desenvolver el `detail` es lo que hace que esto funcione de verdad: sin eso
 * recibía el objeto envolvente, no reconocía nada y devolvía un mapa vacío —
 * los formularios quedaban sin un solo error bajo sus campos.
 */
export function erroresDeServidor(cuerpo: unknown): Record<string, string> {
  const errores: Record<string, string> = {};
  const detail =
    cuerpo !== null && typeof cuerpo === "object" && "detail" in cuerpo
      ? (cuerpo as { detail: unknown }).detail
      : cuerpo;

  if (Array.isArray(detail)) {
    for (const item of detail) {
      const campo = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : undefined;
      if (typeof campo === "string" && typeof item?.msg === "string") {
        errores[campo] = enEspanol(item);
      }
    }
  } else if (typeof detail === "string") {
    errores._general = detail;
  }
  return errores;
}

