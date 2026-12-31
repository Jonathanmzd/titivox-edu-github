/**
 * Botón de sólo icono, para las acciones que viven dentro de una fila.
 *
 * En un listado la palabra estorba: veinte filas repitiendo "Aprobar" y
 * "Rechazar" son ruido, y la columna de acciones se come el ancho que
 * necesitan los datos. El icono mide lo mismo en todas las filas y el texto
 * aparece al pasar el mouse.
 *
 * Todos se ven igual: el icono en negro, en silueta, sin fondo ni borde. El
 * color no distingue una acción de otra —borrar, rechazar o aprobar—: lo
 * hacen el icono y la descripción del globo, y las acciones que no se pueden
 * deshacer piden confirmación.
 *
 * `etiqueta` no es opcional: es lo que lee un lector de pantalla y lo que
 * muestra el globo, así que un botón sin ella no se puede construir.
 */

import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import type { IconoBoton } from "./Button";
import { colors, fontSize, iconSize, radius, spacing } from "./tokens";

export interface BotonIconoProps {
  etiqueta: string;
  Icono: IconoBoton;
  onPress: (e: GestureResponderEvent) => void;
  loading?: boolean;
  disabled?: boolean;
}

export function BotonIcono({ etiqueta, Icono, onPress, loading, disabled }: Readonly<BotonIconoProps>) {
  const [encima, setEncima] = useState(false);
  const inhabilitado = disabled || loading;

  return (
    <View style={styles.contenedor}>
      {encima && !inhabilitado && (
        <View style={styles.globo} pointerEvents="none">
          <Text style={styles.globoTexto}>{etiqueta}</Text>
        </View>
      )}
      <Pressable
        onPress={onPress}
        onHoverIn={() => setEncima(true)}
        onHoverOut={() => setEncima(false)}
        disabled={inhabilitado}
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ disabled: inhabilitado, busy: loading }}
        hitSlop={4}
        style={({ pressed }) => [
          styles.base,
          inhabilitado && styles.inhabilitado,
          pressed && !inhabilitado && styles.presionado,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <Icono size={iconSize.md} color={colors.text} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: "center" },
  base: {
    width: 28,
    height: 28,
    borderRadius: radius,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  inhabilitado: { opacity: 0.35 },
  presionado: { opacity: 0.6 },
  globo: {
    position: "absolute",
    bottom: "100%",
    marginBottom: spacing.xs,
    backgroundColor: colors.text,
    borderRadius: radius / 2,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    zIndex: 10,
  },
  globoTexto: { color: colors.primaryText, fontSize: fontSize.xs, fontWeight: "600" },
});
