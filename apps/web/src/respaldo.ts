/** Descargar el avance como archivo y elegir uno para restaurarlo. */

import { respaldoApi } from "@titivox-edu/api";

export function descargarRespaldo(): void {
  const respaldo = respaldoApi.exportar();
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([JSON.stringify(respaldo)], { type: "application/json" }));
  enlace.download = `titivox-edu-avance-${respaldo.exportado_at.slice(0, 10)}.json`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

/** El texto del archivo elegido, o `null` si se cierra sin elegir. */
export function elegirRespaldo(): Promise<string | null> {
  return new Promise((resolver) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = ".json,application/json";
    campo.onchange = () => {
      const archivo = campo.files?.[0];
      resolver(archivo ? archivo.text() : null);
    };
    campo.oncancel = () => resolver(null);
    campo.click();
  });
}
