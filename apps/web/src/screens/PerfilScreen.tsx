/**
 * El perfil del estudiante: quién es, cuánto lleva aprobado en cada curso y
 * el respaldo de su avance. No se piden datos personales.
 *
 * El avance vive en este navegador; para llevarlo a otro dispositivo se
 * descarga aquí y se restaura allá. Restaurar suma: no quita nada aprobado.
 */

import { respaldoApi } from "@titivox-edu/api";
import { ApiError, useAuth } from "@titivox-edu/core";
import { Avatar, BarraProgreso, Button, colors, fontSize, radius, spacing } from "@titivox-edu/ui";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import {
  ArrowDownTrayIcon,
  ArrowLeftStartOnRectangleIcon,
  ArrowUpTrayIcon,
} from "react-native-heroicons/outline";
import { useOutletContext } from "react-router-dom";
import type { ContextoApp } from "../layout/AppShell";
import { descargarRespaldo, elegirRespaldo } from "../respaldo";

export function PerfilScreen() {
  const { estudiante, logout } = useAuth();
  const { modulos, recargarModulos } = useOutletContext<ContextoApp>();
  const [aviso, setAviso] = useState<{ bien: boolean; texto: string } | null>(null);

  if (!estudiante) return null;
  const nombre = `${estudiante.nombres} ${estudiante.apellidos}`.trim();

  async function restaurar() {
    setAviso(null);
    const texto = await elegirRespaldo();
    if (texto === null) return;
    try {
      respaldoApi.restaurar(texto);
      recargarModulos();
      setAviso({ bien: true, texto: "Avance restaurado." });
    } catch (e) {
      setAviso({ bien: false, texto: e instanceof ApiError ? String(e.detail) : "No se pudo leer el archivo." });
    }
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.identidad}>
        <Avatar nombre={nombre || estudiante.email} tamano={72} />
        <View style={styles.datos}>
          <Text style={styles.nombre}>{nombre}</Text>
          <Text style={styles.email}>{estudiante.email}</Text>
        </View>
      </View>

      <View style={styles.bloque}>
        <Text style={styles.tituloBloque}>Mi avance</Text>
        {modulos === null ? <ActivityIndicator color={colors.primary} /> : null}
        {modulos?.map((m) => (
          <View key={m.slug} style={styles.curso}>
            <Text style={styles.cursoTexto}>
              {m.titulo}: {m.aprobadas} de {m.secciones.length} secciones
            </Text>
            <BarraProgreso valor={m.aprobadas} maximo={m.secciones.length} etiqueta={`Avance de ${m.titulo}`} />
          </View>
        ))}
      </View>

      <View style={styles.bloque}>
        <Text style={styles.tituloBloque}>Respaldo</Text>
        <Text style={styles.ayuda}>
          Tu avance se guarda sólo en este navegador. Descárgalo para no perderlo o para continuar en otro dispositivo.
        </Text>
        <View style={styles.acciones}>
          <Button label="Descargar avance" Icono={ArrowDownTrayIcon} onPress={descargarRespaldo} tamano="grande" />
          <Button
            label="Restaurar avance"
            Icono={ArrowUpTrayIcon}
            variant="secondary"
            tamano="grande"
            onPress={() => void restaurar()}
          />
        </View>
        {aviso ? (
          <Text style={aviso.bien ? styles.bien : styles.error} accessibilityRole="alert">
            {aviso.texto}
          </Text>
        ) : null}
      </View>

      <View style={styles.acciones}>
        <Button
          label="Cerrar sesión"
          Icono={ArrowLeftStartOnRectangleIcon}
          variant="secondary"
          tamano="grande"
          onPress={() => void logout()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
    width: "100%",
    maxWidth: 760,
  },
  identidad: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  datos: { flex: 1, gap: spacing.xs },
  nombre: { fontSize: fontSize.xl, fontWeight: "700", color: colors.text },
  email: { fontSize: fontSize.md, color: colors.textMuted },
  bloque: {
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
  },
  tituloBloque: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  curso: { gap: spacing.xs },
  cursoTexto: { fontSize: fontSize.md, color: colors.text },
  ayuda: { fontSize: fontSize.md, color: colors.textMuted },
  acciones: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  bien: { fontSize: fontSize.md, color: colors.exitoOscuro },
  error: { fontSize: fontSize.md, color: colors.error },
});
