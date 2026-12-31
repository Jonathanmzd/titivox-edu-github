/**
 * Envoltorio de campo: label, el control y el mensaje de error, con el espacio
 * del error RESERVADO en el layout para que el formulario no "salte" al
 * aparecer.
 */

import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "./tokens";

export interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({ label, error, required, children }: Readonly<FormFieldProps>) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label}
        {required ? " *" : ""}
      </Text>
      {children}
      <Text style={[styles.error, !error && styles.errorHidden]} accessibilityLiveRegion="polite">
        {error ?? " "}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  error: {
    fontSize: fontSize.sm,
    color: colors.error,
    marginTop: spacing.xs,
    minHeight: 13,
  },
  errorHidden: {
    opacity: 0,
  },
});
