/**
 * Barra de progreso redondeada: el relleno crece con una animación corta.
 * La usan la sesión de práctica, el camino del módulo y la lista de cursos.
 */

import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { colors, radios } from "./tokens";

export interface BarraProgresoProps {
  valor: number;
  maximo: number;
  /** Alto de la barra en píxeles. */
  alto?: number;
  etiqueta?: string;
}

export function BarraProgreso({ valor, maximo, alto = 12, etiqueta }: Readonly<BarraProgresoProps>) {
  const fraccion = maximo > 0 ? Math.min(1, Math.max(0, valor / maximo)) : 0;
  const animada = useRef(new Animated.Value(fraccion)).current;

  useEffect(() => {
    Animated.timing(animada, {
      toValue: fraccion,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [fraccion, animada]);

  const ancho = animada.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  return (
    <View
      style={[styles.pista, { height: alto }]}
      accessibilityRole="progressbar"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ min: 0, max: maximo, now: valor }}
    >
      <Animated.View style={[styles.relleno, { width: ancho }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pista: { width: "100%", borderRadius: radios.pill, backgroundColor: colors.borderSoft, overflow: "hidden" },
  relleno: { height: "100%", borderRadius: radios.pill, backgroundColor: colors.exito },
});
