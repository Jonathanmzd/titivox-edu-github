/**
 * Piezas compartidas por la práctica y la explicación del módulo A1: la
 * tarjeta de una lección, la ficha que se toca y el mensaje de acierto o error.
 */

import { BotonVoz, altoTactil, colors, fontSize, fontSizeGrande, radios, radius, relieve, spacing } from "@titivox-edu/ui";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export function Tarjeta({
  titulo,
  regla,
  acciones,
  children,
}: Readonly<{ titulo: string; regla?: string; acciones?: ReactNode; children: ReactNode }>) {
  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text style={styles.titulo}>{titulo}</Text>
        {acciones}
      </View>
      {regla ? (
        <View style={styles.regla}>
          <Text style={styles.reglaTexto}>
            <Text style={styles.reglaEtiqueta}>Regla rápida: </Text>
            {regla}
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** La etiqueta de para qué se usa el verbo en el ejercicio (sección 2). */
export function EtiquetaUso({ uso }: Readonly<{ uso?: string }>) {
  if (!uso) return null;
  return (
    <View style={styles.etiquetaUso}>
      <Text style={styles.etiquetaUsoTexto}>{uso}</Text>
    </View>
  );
}

export type EstadoFicha = "normal" | "elegida" | "correcta" | "incorrecta";

/** La ficha que se toca en los ejercicios: relieve, 48 px de alto y, con
 * `ancha`, todo el ancho de la columna. Al revisar, se pinta de verde o rojo. */
export function Ficha({
  texto,
  estado = "normal",
  onPress,
  disabled,
  ancha,
}: Readonly<{ texto: string; estado?: EstadoFicha; onPress?: () => void; disabled?: boolean; ancha?: boolean }>) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.ficha,
        ancha && styles.fichaAncha,
        estado === "elegida" && styles.fichaElegida,
        estado === "correcta" && styles.fichaCorrecta,
        estado === "incorrecta" && styles.fichaIncorrecta,
        pressed && !disabled && onPress ? styles.fichaPresionada : null,
      ]}
    >
      <Text
        style={[
          styles.fichaTexto,
          estado === "elegida" && styles.fichaTextoElegida,
          estado === "correcta" && styles.fichaTextoCorrecta,
          estado === "incorrecta" && styles.fichaTextoIncorrecta,
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

/** `voz`: la frase en inglés que dice la bocina; sólo se ofrece al acertar. */
export function Resultado({
  acierto,
  voz,
  children,
}: Readonly<{ acierto: boolean; voz?: string; children: ReactNode }>) {
  return (
    <View style={[styles.resultado, acierto ? styles.resultadoBien : styles.resultadoMal]}>
      <Text style={[styles.resultadoTexto, acierto ? styles.textoBien : styles.textoMal]}>
        {acierto ? "Correcto. " : "Incorrecto. "}
        {children}
      </Text>
      {acierto && voz ? <BotonVoz texto={voz} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    width: "100%",
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radios.lg,
    borderWidth: 2,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
  },
  cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  titulo: { flexShrink: 1, fontSize: fontSizeGrande.boton + 2, fontWeight: "800", color: colors.text },
  regla: { backgroundColor: colors.primarySoft, borderRadius: radius, padding: spacing.md },
  reglaTexto: { fontSize: fontSize.md, color: colors.text },
  reglaEtiqueta: { fontWeight: "700", color: colors.primaryOscuro },
  etiquetaUso: {
    alignSelf: "flex-start",
    backgroundColor: colors.primarySoft,
    borderRadius: radius,
    paddingVertical: 2,
    paddingHorizontal: spacing.md,
  },
  etiquetaUsoTexto: { fontSize: fontSize.sm, fontWeight: "700", color: colors.primaryOscuro },
  ficha: {
    minHeight: altoTactil,
    justifyContent: "center",
    borderWidth: 2,
    borderBottomWidth: relieve,
    borderColor: colors.border,
    borderRadius: radios.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background,
  },
  fichaAncha: { alignSelf: "stretch" },
  fichaPresionada: { borderBottomWidth: 2, marginTop: relieve - 2, backgroundColor: colors.surfaceMuted },
  fichaElegida: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  fichaCorrecta: { borderColor: colors.exito, backgroundColor: colors.exitoSoft },
  fichaIncorrecta: { borderColor: colors.borderError, backgroundColor: colors.errorSoft },
  fichaTexto: { fontSize: fontSizeGrande.boton + 2, fontWeight: "600", color: colors.text },
  fichaTextoElegida: { color: colors.primaryOscuro, fontWeight: "700" },
  fichaTextoCorrecta: { color: colors.exitoOscuro, fontWeight: "700" },
  fichaTextoIncorrecta: { color: colors.error, fontWeight: "700" },
  resultado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderRadius: radius,
    padding: spacing.md,
  },
  resultadoBien: { backgroundColor: colors.exitoSoft },
  resultadoMal: { backgroundColor: colors.errorSoft },
  resultadoTexto: { flexShrink: 1, fontSize: fontSize.md },
  textoBien: { color: colors.exitoOscuro },
  textoMal: { color: colors.error },
});
