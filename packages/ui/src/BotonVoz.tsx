/**
 * Botón de bocina que dice una frase en inglés en voz alta.
 *
 * Usa la voz del propio dispositivo (`speechSynthesis`), así que no sube
 * nada a ningún servicio y funciona sin conexión. Si el navegador no tiene
 * voces, el botón no se pinta: un botón que no suena es peor que ninguno.
 * Tocarlo otra vez corta lo que esté sonando y vuelve a empezar.
 */

import { SpeakerWaveIcon } from "react-native-heroicons/outline";
import { Platform } from "react-native";
import { BotonIcono } from "./BotonIcono";

const VELOCIDAD = 0.9;

function hayVoz(): boolean {
  return Platform.OS === "web" && typeof window !== "undefined" && "speechSynthesis" in window;
}

function decir(texto: string, idioma: string) {
  const sintetizador = window.speechSynthesis;
  sintetizador.cancel();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = idioma;
  frase.rate = VELOCIDAD;
  const voz = sintetizador.getVoices().find((v) => v.lang.replace("_", "-").startsWith(idioma));
  if (voz) frase.voice = voz;
  sintetizador.speak(frase);
}

export function BotonVoz({ texto, idioma = "en-US" }: Readonly<{ texto: string; idioma?: string }>) {
  if (!hayVoz()) return null;
  return <BotonIcono etiqueta="Escuchar" Icono={SpeakerWaveIcon} onPress={() => decir(texto, idioma)} />;
}
