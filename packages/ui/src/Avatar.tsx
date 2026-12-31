/**
 * La foto del estudiante en un círculo, o sus iniciales sobre el primario si
 * no tiene foto (o si la foto no carga).
 */

import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { colors } from "./tokens";

export interface AvatarProps {
  nombre: string;
  fotoUrl?: string | null;
  tamano?: number;
}

export function iniciales(nombre: string): string {
  return nombre
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function Avatar({ nombre, fotoUrl, tamano = 26 }: Readonly<AvatarProps>) {
  const [fallo, setFallo] = useState(false);

  useEffect(() => setFallo(false), [fotoUrl]);

  const circulo = { width: tamano, height: tamano, borderRadius: tamano / 2 };

  if (fotoUrl && !fallo) {
    return (
      <Image
        source={{ uri: fotoUrl }}
        style={[styles.foto, circulo]}
        onError={() => setFallo(true)}
        accessibilityLabel={`Foto de ${nombre}`}
      />
    );
  }

  return (
    <View style={[styles.fondo, circulo]}>
      <Text style={[styles.iniciales, { fontSize: Math.round(tamano * 0.38) }]}>{iniciales(nombre) || "?"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  foto: { backgroundColor: colors.primarySoft },
  fondo: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  iniciales: { color: colors.primaryText, fontWeight: "700" },
});
