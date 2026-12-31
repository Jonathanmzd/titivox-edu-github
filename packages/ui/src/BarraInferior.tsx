/**
 * Barra de pestañas fija al pie del celular: Aprender, Cursos, Perfil y, para
 * quien administra, Contenido. Presentacional como `Sidebar`: recibe los
 * ítems armados y avisa cuál se tocó. Respeta la zona segura de abajo
 * (la barra de gestos del teléfono).
 */

import { Pressable, StyleSheet, Text, View } from "react-native";
import type { IconoBoton } from "./Button";
import { altoTactil, colors, fontSize, iconSize, radios, spacing } from "./tokens";

export interface ItemBarraInferior {
  clave: string;
  label: string;
  Icono: IconoBoton;
  activo?: boolean;
  onPress: () => void;
}

export function BarraInferior({ items }: Readonly<{ items: readonly ItemBarraInferior[] }>) {
  return (
    <View style={styles.barra} accessibilityRole="tablist">
      {items.map(({ clave, label, Icono, activo, onPress }) => (
        <Pressable
          key={clave}
          onPress={onPress}
          accessibilityRole="tab"
          accessibilityState={{ selected: !!activo }}
          style={[styles.item, activo && styles.itemActivo]}
        >
          <Icono size={iconSize.lg + 6} color={activo ? colors.primaryOscuro : colors.textMuted} />
          <Text style={[styles.label, activo && styles.labelActivo]} numberOfLines={1}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: "max(8px, env(safe-area-inset-bottom))" as unknown as number,
    backgroundColor: colors.background,
    borderTopWidth: 2,
    borderTopColor: colors.borderSoft,
  },
  item: {
    flex: 1,
    minHeight: altoTactil,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: radios.md,
    borderWidth: 2,
    borderColor: "transparent",
  },
  itemActivo: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  label: { fontSize: fontSize.sm, fontWeight: "700", color: colors.textMuted },
  labelActivo: { color: colors.primaryOscuro },
});
