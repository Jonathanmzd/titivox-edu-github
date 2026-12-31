/**
 * Detección de dispositivo, compartida por web y móvil.
 *
 * El ancho solo no alcanza: una ventana de escritorio angosta mide lo mismo
 * que un celular, y una tablet en vertical mide lo mismo que un escritorio
 * chico. Lo que los separa de verdad es el **tipo de puntero**: `coarse` es
 * un dedo, `fine` es un mouse. Combinando los dos, la clasificación aguanta
 * casos que el ancho solo confunde.
 *
 *   celular    = dedo + pantalla angosta
 *   tablet     = dedo + pantalla ancha
 *   escritorio = mouse (sin importar el ancho: achicar la ventana en una PC
 *                no la convierte en un teléfono)
 */

import { useEffect, useState } from "react";
import { Platform, useWindowDimensions } from "react-native";

export type Dispositivo = "celular" | "tablet" | "escritorio";

/** Debajo de esto, con dedo, es un teléfono. Coincide con el breakpoint que
 * usan los layouts para pasar a una sola columna. */
export const ANCHO_CELULAR = 768;

function punteroGrueso(): boolean {
  if (Platform.OS !== "web") return true;
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(pointer: coarse)").matches;
}

export function useDispositivo(): Dispositivo {
  const { width } = useWindowDimensions();
  const [tactil, setTactil] = useState(punteroGrueso);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(pointer: coarse)");
    const alCambiar = () => setTactil(mq.matches);
    mq.addEventListener("change", alCambiar);
    return () => mq.removeEventListener("change", alCambiar);
  }, []);

  if (!tactil) return "escritorio";
  return width < ANCHO_CELULAR ? "celular" : "tablet";
}

/** Atajo para lo que más se pregunta: ¿pinto la versión de una columna? */
export function useEsCelular(): boolean {
  return useDispositivo() === "celular";
}
