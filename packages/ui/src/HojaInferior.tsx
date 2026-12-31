/**
 * Hoja que sube desde abajo cuando el estudiante comprueba una respuesta:
 * verde si acertó, roja si no. Lleva el título, el texto que explica, un
 * hueco para la bocina y el botón para seguir. Se anuncia a los lectores de
 * pantalla como una alerta.
 */

import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { CheckCircleIcon, XCircleIcon } from "react-native-heroicons/solid";
import { Button, type IconoBoton } from "./Button";
import { colors, fontSize, fontSizeGrande, spacing } from "./tokens";

export interface HojaInferiorProps {
  acierto: boolean;
  titulo: string;
  texto?: string;
  /** Va a la derecha del título: la bocina que dice la frase. */
  acciones?: ReactNode;
  etiquetaBoton: string;
  IconoBoton: IconoBoton;
  onContinuar: () => void;
}

const ALTO_DE_ENTRADA = 220;

export function HojaInferior({
  acierto,
  titulo,
  texto,
  acciones,
  etiquetaBoton,
  IconoBoton,
  onContinuar,
}: Readonly<HojaInferiorProps>) {
  const desplazamiento = useRef(new Animated.Value(ALTO_DE_ENTRADA)).current;

  useEffect(() => {
    Animated.timing(desplazamiento, {
      toValue: 0,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [desplazamiento]);

  const Icono = acierto ? CheckCircleIcon : XCircleIcon;
  const color = acierto ? colors.exitoOscuro : colors.error;

  return (
    <Animated.View
      accessibilityRole="alert"
      style={[styles.hoja, acierto ? styles.bien : styles.mal, { transform: [{ translateY: desplazamiento }] }]}
    >
      <View style={styles.contenido}>
        <View style={styles.cabecera}>
          <Icono size={28} color={color} />
          <Text style={[styles.titulo, { color }]}>{titulo}</Text>
          {acciones}
        </View>
        {texto ? <Text style={[styles.texto, { color }]}>{texto}</Text> : null}
        <Button
          label={etiquetaBoton}
          Icono={IconoBoton}
          onPress={onContinuar}
          variant={acierto ? "exito" : "danger"}
          tamano="grande"
          bloque
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hoja: {
    width: "100%",
    padding: spacing.xl,
    paddingBottom: "max(16px, env(safe-area-inset-bottom))" as unknown as number,
  },
  contenido: { width: "100%", maxWidth: 640, alignSelf: "center", gap: spacing.lg },
  bien: { backgroundColor: colors.exitoSoft },
  mal: { backgroundColor: colors.errorSoft },
  cabecera: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  titulo: { flex: 1, fontSize: fontSizeGrande.ejercicio, fontWeight: "800" },
  texto: { fontSize: fontSize.xl, fontWeight: "600" },
});
