 /**
 * Botón con estado de carga ("botón de envío con estado loading
 * y deshabilitado mientras se envía").
 *
 * El icono es obligatorio: todos los botones de la aplicación se leen como
 * icono + texto, así que el tipo lo exige en lugar de dejarlo al criterio de
 * cada pantalla.
 *
 * Tiene dos tamaños. `normal` es el de los formularios y la administración.
 * `grande` es el de la práctica y el celular: 48 px de alto, letra en
 * mayúsculas y un borde inferior que lo hace ver con relieve; al presionarlo
 * el borde se hunde.
 */

import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { altoTactil, colors, fontSize, fontSizeGrande, iconSize, radios, radius, relieve, spacing } from "./tokens";

/** Cualquier icono de heroicons encaja: sólo se le pasan tamaño y color. */
export type IconoBoton = (props: { size?: number; color?: string }) => ReactNode;

/** react-native-web agrega `hovered` al estado de `Pressable`; los tipos de
 * react-native no lo conocen. */
type EstadoWeb = { pressed: boolean; hovered?: boolean };

export type VarianteBoton = "primary" | "secondary" | "danger" | "exito";

export interface ButtonProps {
  label: string;
  Icono: IconoBoton;
  onPress: (e: GestureResponderEvent) => void;
  variant?: VarianteBoton;
  tamano?: "normal" | "grande";
  /** El botón ocupa todo el ancho disponible. */
  bloque?: boolean;
  loading?: boolean;
  disabled?: boolean;
  /** El icono va después del texto: sirve para "Siguiente" y poco más. */
  iconoAlFinal?: boolean;
}

const RELIEVE_DE: Record<VarianteBoton, string> = {
  primary: colors.primaryOscuro,
  secondary: colors.border,
  danger: colors.borderError,
  exito: colors.exitoOscuro,
};

const FONDO_DE: Record<VarianteBoton, string> = {
  primary: colors.primary,
  secondary: colors.background,
  danger: colors.error,
  exito: colors.exito,
};

export function Button({
  label,
  Icono,
  onPress,
  variant = "primary",
  tamano = "normal",
  bloque,
  loading,
  disabled,
  iconoAlFinal,
}: Readonly<ButtonProps>) {
  const isDisabled = disabled || loading;
  const grande = tamano === "grande";
  const colorContenido = variant === "secondary" ? colors.text : colors.primaryText;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={(estado) => {
        const activo = !isDisabled && (estado.pressed || (estado as EstadoWeb).hovered);
        const hundido = grande && !isDisabled && estado.pressed;
        return [
          styles.base,
          { backgroundColor: FONDO_DE[variant] },
          variant === "secondary" && styles.secondary,
          grande && styles.grande,
          grande && { borderBottomColor: RELIEVE_DE[variant], borderBottomWidth: hundido ? 0 : relieve },
          hundido && { marginTop: relieve },
          bloque && styles.bloque,
          isDisabled && styles.disabled,
          activo && !grande && (variant === "primary" ? styles.primaryActivo : styles.pressed),
          activo && grande && !hundido && variant === "primary" && styles.primaryActivo,
        ];
      }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === "secondary" ? colors.primary : colors.primaryText} />
      ) : (
        <View style={[styles.contenido, iconoAlFinal && styles.contenidoInvertido]}>
          <Icono size={grande ? iconSize.lg : iconSize.sm} color={colorContenido} />
          <Text
            style={[
              styles.text,
              variant === "secondary" && styles.textSecondary,
              grande && styles.textGrande,
            ]}
          >
            {grande ? label.toUpperCase() : label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 32,
  },
  grande: {
    minHeight: altoTactil,
    borderRadius: radios.md,
    paddingHorizontal: spacing.xl,
  },
  bloque: {
    alignSelf: "stretch",
  },
  contenido: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  contenidoInvertido: {
    flexDirection: "row-reverse",
  },
  primaryActivo: {
    backgroundColor: colors.primaryOscuro,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    color: colors.primaryText,
    fontWeight: "700",
    fontSize: fontSize.md,
  },
  textGrande: {
    fontSize: fontSizeGrande.boton,
    letterSpacing: 0.5,
  },
  textSecondary: {
    color: colors.text,
  },
});
