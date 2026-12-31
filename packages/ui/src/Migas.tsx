/**
 * Migas de pan: "A1 Elementary / S1 Verbo to be". Cada tramo menos el último
 * se puede tocar para volver a ese nivel; el último es donde se está y no
 * hace nada.
 */

import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "./tokens";

export interface Miga {
  label: string;
  /** Sin `onPress`, el tramo no se puede tocar. */
  onPress?: () => void;
}

export function Migas({ tramos }: Readonly<{ tramos: readonly Miga[] }>) {
  return (
    <View style={styles.fila} accessibilityRole="header">
      {tramos.map((t, i) => {
        const ultimo = i === tramos.length - 1;
        return (
          <View key={`${i}-${t.label}`} style={styles.tramo}>
            {t.onPress && !ultimo ? (
              <Pressable onPress={t.onPress} accessibilityRole="link" hitSlop={6}>
                <Text style={styles.enlace}>{t.label}</Text>
              </Pressable>
            ) : (
              <Text style={ultimo ? styles.actual : styles.texto}>{t.label}</Text>
            )}
            {ultimo ? null : <Text style={styles.separador}>/</Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  tramo: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  enlace: { fontSize: fontSize.lg, fontWeight: "600", color: colors.primaryOscuro },
  texto: { fontSize: fontSize.lg, color: colors.textMuted },
  actual: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  separador: { fontSize: fontSize.lg, color: colors.textMuted },
});
