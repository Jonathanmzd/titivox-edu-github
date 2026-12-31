/**
 * Los cuatro tipos de ejercicio de la práctica (completar, bloques, detectar
 * el error y traducir), pintados de a uno por pantalla.
 *
 * Los ejercicios son **controlados**: no corrigen ni dicen si acertaste. La
 * sesión (`SesionLeccion`) guarda la respuesta, y cuando el estudiante toca
 * «Comprobar» le pide el veredicto a `corregir`, que son funciones puras. Así
 * el botón, la hoja de resultado y el progreso viven en un solo lugar.
 */

import type { TipoLeccion } from "@titivox-edu/api";
import {
  mezclar,
  normalizarRespuesta,
  type ItemError,
  type ItemHueco,
  type ItemTraduccion,
  type RetoBloques,
} from "@titivox-edu/core";
import { FormField, Input, colors, fontSizeGrande, radios, spacing } from "@titivox-edu/ui";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { EtiquetaUso, Ficha, type EstadoFicha } from "./componentes";

/** Lo que la sesión le dice al estudiante después de comprobar. */
export interface Veredicto {
  acierto: boolean;
  titulo: string;
  texto: string;
  voz?: string;
}

/** Una palabra del ejercicio de bloques; el `id` es su posición en el orden correcto. */
interface Bloque {
  id: number;
  texto: string;
}

export interface PropsEjercicio<T, R> {
  item: T;
  respuesta: R;
  revisado: boolean;
  alCambiar: (respuesta: R) => void;
}

const preguntaEnIngles = (p: string) => p.endsWith("?") && !/[¿áéíóúñ“]/i.test(p);

const ordenDeError = new WeakMap<ItemError, readonly string[]>();

/** Las dos frases de un ejercicio de error, mezcladas una sola vez por ejercicio. */
export function opcionesDeError(item: ItemError): readonly string[] {
  const guardado = ordenDeError.get(item);
  if (guardado) return guardado;
  const orden = mezclar([item.correcta, item.incorrecta]);
  ordenDeError.set(item, orden);
  return orden;
}

const bloquesDe = (reto: RetoBloques): Bloque[] => mezclar(reto.bloques.map((texto, id) => ({ id, texto })));

/** La consigna que encabeza cada tipo de ejercicio. */
export const CONSIGNA: Record<TipoLeccion, string> = {
  hueco: "Completa la frase",
  bloques: "Ordena las palabras",
  error: "¿Cuál está bien escrita?",
  traduccion: "Traduce al inglés",
};

/** Lo que vale la respuesta antes de que el estudiante toque nada. */
export function respuestaInicial(tipo: TipoLeccion): unknown {
  if (tipo === "bloques") return [];
  if (tipo === "traduccion") return "";
  return null;
}

/** ¿Ya hay algo que comprobar? Habilita el botón «Comprobar». */
export function hayRespuesta(tipo: TipoLeccion, item: unknown, respuesta: unknown): boolean {
  if (tipo === "bloques") return (respuesta as number[]).length === (item as RetoBloques).bloques.length;
  if (tipo === "traduccion") return (respuesta as string).trim().length > 0;
  return respuesta !== null;
}

const palabrasArmadas = (reto: RetoBloques, ids: readonly number[]) => ids.map((id) => reto.bloques[id]);

function corregirHueco(item: ItemHueco, elegida: string | null): Veredicto {
  const completa = item.frase.replace("___", item.correcta);
  const acierto = elegida === item.correcta;
  return {
    acierto,
    titulo: acierto ? "¡Bien!" : "Respuesta correcta:",
    texto: completa,
    voz: acierto ? completa : undefined,
  };
}

function corregirBloques(reto: RetoBloques, ids: readonly number[]): Veredicto {
  const acierto = palabrasArmadas(reto, ids).every((p, i) => p === reto.bloques[i]);
  return {
    acierto,
    titulo: acierto ? "¡Bien!" : "Respuesta correcta:",
    texto: acierto ? reto.traduccion : reto.bloques.join(" "),
    voz: acierto ? reto.traduccion : undefined,
  };
}

function corregirError(item: ItemError, elegida: string | null): Veredicto {
  const acierto = elegida === item.correcta;
  return {
    acierto,
    titulo: acierto ? "¡Bien!" : "Respuesta correcta:",
    texto: acierto ? item.motivo : `“${item.correcta}”. ${item.motivo}`,
    voz: acierto ? (preguntaEnIngles(item.pregunta) ? `${item.pregunta} ${item.correcta}` : item.correcta) : undefined,
  };
}

function corregirTraduccion(item: ItemTraduccion, texto: string, rendido: boolean): Veredicto {
  const limpio = normalizarRespuesta(texto);
  if (!rendido && item.aceptadas.includes(limpio)) {
    return { acierto: true, titulo: "¡Bien!", texto: item.mostrar, voz: item.mostrar.split(" / ")[0] };
  }
  const trampa = !rendido && item.trampa && limpio === item.trampa.respuesta ? `${item.trampa.mensaje} ` : "";
  return { acierto: false, titulo: "Respuesta correcta:", texto: `${trampa}${item.mostrar}` };
}

/**
 * El veredicto de una respuesta. `rendido` es el botón «No lo sé» de la
 * traducción: cuenta como fallo aunque haya algo escrito.
 */
export function corregir(tipo: TipoLeccion, item: unknown, respuesta: unknown, rendido = false): Veredicto {
  if (tipo === "hueco") return corregirHueco(item as ItemHueco, respuesta as string | null);
  if (tipo === "bloques") return corregirBloques(item as RetoBloques, respuesta as number[]);
  if (tipo === "error") return corregirError(item as ItemError, respuesta as string | null);
  return corregirTraduccion(item as ItemTraduccion, respuesta as string, rendido);
}

/** Las opciones que se pueden elegir con el teclado (teclas 1 a 6). */
export function opcionesDe(tipo: TipoLeccion, item: unknown): readonly string[] {
  if (tipo === "hueco") return (item as ItemHueco).opciones;
  if (tipo === "error") return opcionesDeError(item as ItemError);
  return [];
}

/** Elegida antes de comprobar; al comprobar, la correcta en verde y la mala elegida en rojo. */
const estadoDeOpcion = (texto: string, elegida: string | null, correcta: string, revisado: boolean): EstadoFicha => {
  if (!revisado) return texto === elegida ? "elegida" : "normal";
  if (texto === correcta) return "correcta";
  return texto === elegida ? "incorrecta" : "normal";
};

function Hueco({ item, respuesta, revisado, alCambiar }: Readonly<PropsEjercicio<ItemHueco, string | null>>) {
  const [antes, despues] = item.frase.split("___");
  const acierto = revisado && respuesta === item.correcta;
  return (
    <View style={styles.ejercicio}>
      <EtiquetaUso uso={item.uso} />
      <Text style={styles.frase}>
        {antes}
        <Text style={[styles.hueco, revisado && (acierto ? styles.textoBien : styles.textoMal)]}>
          {respuesta ?? "_____"}
        </Text>
        {despues}
      </Text>
      {item.pista ? <Text style={styles.ayuda}>{item.pista}</Text> : null}
      <View style={styles.opciones}>
        {item.opciones.map((o) => (
          <Ficha
            key={o}
            ancha
            texto={o}
            estado={estadoDeOpcion(o, respuesta, item.correcta, revisado)}
            onPress={() => alCambiar(o)}
            disabled={revisado}
          />
        ))}
      </View>
    </View>
  );
}

function Bloques({ item, respuesta, revisado, alCambiar }: Readonly<PropsEjercicio<RetoBloques, number[]>>) {
  const todos = useMemo(() => bloquesDe(item), [item]);
  const armada = respuesta.map((id) => todos.find((b) => b.id === id)).filter((b): b is Bloque => b !== undefined);
  const banco = todos.filter((b) => !respuesta.includes(b.id));
  const completa = respuesta.length === item.bloques.length;
  const acierto = completa && armada.every((b, i) => b.texto === item.bloques[i]);

  return (
    <View style={styles.ejercicio}>
      <EtiquetaUso uso={item.uso} />
      <Text style={styles.frase}>“{item.enunciado}”</Text>
      <View style={[styles.zona, revisado && (acierto ? styles.zonaBien : styles.zonaMal)]}>
        {armada.map((b) => (
          <Ficha
            key={b.id}
            texto={b.texto}
            estado="elegida"
            disabled={revisado}
            onPress={() => alCambiar(respuesta.filter((id) => id !== b.id))}
          />
        ))}
      </View>
      <View style={styles.fila}>
        {banco.map((b) => (
          <Ficha key={b.id} texto={b.texto} disabled={revisado} onPress={() => alCambiar([...respuesta, b.id])} />
        ))}
      </View>
    </View>
  );
}

function Detecta({ item, respuesta, revisado, alCambiar }: Readonly<PropsEjercicio<ItemError, string | null>>) {
  const opciones = opcionesDeError(item);
  return (
    <View style={styles.ejercicio}>
      <EtiquetaUso uso={item.uso} />
      <Text style={styles.frase}>{item.pregunta}</Text>
      <Text style={styles.ayuda}>{item.uso ? "¿Cuál es la traducción correcta?" : "Elige la correcta."}</Text>
      <View style={styles.opciones}>
        {opciones.map((o) => (
          <Ficha
            key={o}
            ancha
            texto={o}
            estado={estadoDeOpcion(o, respuesta, item.correcta, revisado)}
            onPress={() => alCambiar(o)}
            disabled={revisado}
          />
        ))}
      </View>
    </View>
  );
}

function Traduccion({ item, respuesta, revisado, alCambiar }: Readonly<PropsEjercicio<ItemTraduccion, string>>) {
  return (
    <View style={styles.ejercicio}>
      <EtiquetaUso uso={item.uso} />
      <Text style={styles.frase}>“{item.enunciado}”</Text>
      <FormField label="Tu respuesta en inglés">
        <Input
          value={respuesta}
          onChangeText={alCambiar}
          editable={!revisado}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
      </FormField>
    </View>
  );
}

/** El ejercicio que corresponde al tipo de la lección. */
export function Ejercicio({
  tipo,
  item,
  respuesta,
  revisado,
  alCambiar,
}: Readonly<{
  tipo: TipoLeccion;
  item: unknown;
  respuesta: unknown;
  revisado: boolean;
  alCambiar: (respuesta: unknown) => void;
}>) {
  if (tipo === "hueco") {
    return <Hueco item={item as ItemHueco} respuesta={respuesta as string | null} revisado={revisado} alCambiar={alCambiar} />;
  }
  if (tipo === "bloques") {
    return <Bloques item={item as RetoBloques} respuesta={respuesta as number[]} revisado={revisado} alCambiar={alCambiar} />;
  }
  if (tipo === "error") {
    return <Detecta item={item as ItemError} respuesta={respuesta as string | null} revisado={revisado} alCambiar={alCambiar} />;
  }
  return <Traduccion item={item as ItemTraduccion} respuesta={respuesta as string} revisado={revisado} alCambiar={alCambiar} />;
}

const styles = StyleSheet.create({
  ejercicio: { width: "100%", gap: spacing.xl },
  frase: { fontSize: fontSizeGrande.ejercicio, fontWeight: "600", color: colors.text, lineHeight: 30 },
  hueco: { fontWeight: "800", color: colors.primaryOscuro, textDecorationLine: "underline" },
  textoBien: { color: colors.exitoOscuro },
  textoMal: { color: colors.error },
  ayuda: { fontSize: fontSizeGrande.boton, color: colors.textMuted },
  opciones: { gap: spacing.md },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  zona: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 72,
    padding: spacing.md,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.border,
  },
  zonaBien: { borderColor: colors.exito, borderRadius: radios.md },
  zonaMal: { borderColor: colors.borderError, borderRadius: radios.md },
});
