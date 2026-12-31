/**
 * El marco de la pantalla de acceso: la marca, el título, los campos y el
 * mensaje general junto al botón.
 *
 * En el celular no hay tarjeta: todo va a todo el ancho y con letra grande. En
 * pantalla ancha, una tarjeta centrada de 400 px.
 */

import { colors, fontSize, fontSizeGrande, radios, spacing, useEsCelular } from "@titivox-edu/ui";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export function PantallaDeAcceso({
  titulo,
  children,
}: Readonly<{ titulo: string; children: ReactNode }>) {
  const esCelular = useEsCelular();
  return (
    <View style={[styles.pantalla, esCelular && styles.pantallaCelular]}>
      <View style={[styles.tarjeta, esCelular && styles.tarjetaCelular]}>
        <Text style={[styles.marca, esCelular && styles.marcaCelular]}>Titivox Edu</Text>
        <Text style={[styles.titulo, esCelular && styles.tituloCelular]}>{titulo}</Text>
        {children}
      </View>
    </View>
  );
}

/** Lo que no es de ningún campo, en rojo junto al botón. */
export function MensajeGeneral({ mensaje }: Readonly<{ mensaje?: string }>) {
  if (!mensaje) return null;
  return (
    <Text style={styles.general} accessibilityRole="alert">
      {mensaje}
    </Text>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    minHeight: "100vh" as unknown as number,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surfaceMuted,
  },
  pantallaCelular: { justifyContent: "flex-start", backgroundColor: colors.background, paddingTop: spacing.xl * 2 },
  tarjetaCelular: { maxWidth: "100%", gap: spacing.lg, padding: 0, borderWidth: 0, borderRadius: 0 },
  marcaCelular: { fontSize: fontSizeGrande.titulo, paddingBottom: spacing.lg },
  tituloCelular: { fontSize: fontSizeGrande.titulo, textAlign: "left" },
  tarjeta: {
    maxWidth: 400,
    width: "100%",
    padding: spacing.xl,
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radios.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  marca: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    color: colors.primaryOscuro,
    textAlign: "center",
  },
  titulo: {
    fontSize: fontSize.xxl,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  general: {
    fontSize: fontSize.sm,
    color: colors.error,
    textAlign: "center",
  },
});
