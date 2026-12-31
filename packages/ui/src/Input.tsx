/**
 * Input de texto con borde rojo en error. Con el dedo (celular y tablet)
 * mide 48 px de alto y lleva el borde más grueso, como los demás controles
 * táctiles.
 */

import { forwardRef } from "react";
import { StyleSheet, TextInput, type TextInputProps } from "react-native";
import { altoTactil, colors, fontSize, fontSizeGrande, radios, radius, spacing } from "./tokens";
import { useDispositivo } from "./useDispositivo";

export interface InputProps extends TextInputProps {
  error?: boolean;
}

export const Input = forwardRef<TextInput, InputProps>(({ error, style, ...props }, ref) => {
  const tactil = useDispositivo() !== "escritorio";
  return (
    <TextInput
      ref={ref}
      style={[styles.input, tactil && styles.tactil, error && styles.inputError, style]}
      placeholderTextColor={colors.textMuted}
      {...props}
    />
  );
});
Input.displayName = "Input";

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.background,
  },
  tactil: {
    minHeight: altoTactil,
    borderWidth: 2,
    borderRadius: radios.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSizeGrande.boton,
  },
  inputError: {
    borderColor: colors.borderError,
  },
});
