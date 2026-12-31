/**
 * Modal genérico: envuelve el Modal nativo de RN; en web, react-native-web lo
 * resuelve a un overlay con position:fixed.
 *
 * El encabezado es el título en Inter negrita, alineado arriba a la izquierda
 * y en varias líneas si no entra, con la X arriba a la derecha y sin línea
 * debajo. El tamaño del título sale del ancho del modal (`tamanoDelTitulo`):
 * más chico en un celular, más grande en una pantalla ancha.
 */

import { useState, type ReactNode } from "react";
import { Modal as RNModal, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { XMarkIcon } from "react-native-heroicons/outline";
import { colors, fontFamily, iconSize, radius, spacing } from "./tokens";

const TITULO_MINIMO = 15;
const TITULO_MAXIMO = 22;
const TITULO_POR_ANCHO = 0.045;
const ANCHO_INICIAL = 400;

/** El tamaño del título según el ancho del modal, entre un mínimo y un
 * máximo: con 480 px de ancho da 22; en un celular de 360, 16. */
export function tamanoDelTitulo(ancho: number): number {
  return Math.min(TITULO_MAXIMO, Math.max(TITULO_MINIMO, Math.round(ancho * TITULO_POR_ANCHO)));
}

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ visible, onClose, title, children, footer }: Readonly<ModalProps>) {
  const [ancho, setAncho] = useState(ANCHO_INICIAL);
  const tamano = tamanoDelTitulo(ancho);

  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card} onLayout={(e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width)}>
          <View style={styles.header}>
            <Text
              style={[styles.title, { fontSize: tamano, lineHeight: Math.round(tamano * 1.2) }]}
              accessibilityRole="header"
            >
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              style={[styles.close, { height: Math.round(tamano * 1.2) }]}
            >
              <XMarkIcon size={iconSize.lg} color={colors.text} strokeWidth={1.75} />
            </Pressable>
          </View>
          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "90%",
    backgroundColor: colors.background,
    borderRadius: radius * 1.5,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.lg,
    paddingTop: spacing.xl + spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xl + spacing.sm,
  },
  title: {
    flex: 1,
    fontFamily: fontFamily.titulo,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.2,
  },
  close: {
    justifyContent: "center",
  },
  body: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl + spacing.sm,
  },
  bodyContent: {
    gap: spacing.sm,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl + spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
