/**
 * Errores de la API en un formulario con react-hook-form: cada uno va debajo
 * del campo que lo causó y, lo que no es de ningún campo, como `root`, junto
 * al botón.
 */

import { ApiError } from "@titivox-edu/core";
import { erroresDeServidor } from "@titivox-edu/ui";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export function aplicarErroresDeServidor<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  campos: ReadonlyArray<Path<T>>,
  respaldo = "No se pudo completar la operación. Vuelve a intentarlo."
): void {
  if (!(error instanceof ApiError)) {
    setError("root", { message: "No se pudo completar la operación. Vuelve a intentarlo." });
    return;
  }

  const porCampo = erroresDeServidor(error.detail);
  let alguno = false;
  for (const [campo, mensaje] of Object.entries(porCampo)) {
    if ((campos as readonly string[]).includes(campo)) {
      setError(campo as Path<T>, { message: mensaje });
      alguno = true;
    }
  }
  if (!alguno) {
    setError("root", { message: porCampo._general ?? respaldo });
  }
}
