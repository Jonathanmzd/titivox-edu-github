/**
 * La lista de cursos (`/cursos`): los módulos agrupados por su `grupo`
 * ("Inglés"), cada uno como una tarjeta con relieve que dice cuántas
 * secciones lleva aprobadas. Tocarla abre el camino del módulo. En el celular
 * es adonde lleva la pestaña «Cursos» y el selector de la barra de arriba.
 */

import type { ModuloResumen } from "@titivox-edu/api";
import { BarraProgreso, colors, fontSize, fontSizeGrande, radios, relieve, spacing } from "@titivox-edu/ui";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckCircleIcon } from "react-native-heroicons/outline";
import { useNavigate, useOutletContext } from "react-router-dom";
import type { ContextoApp } from "../../layout/AppShell";

/** Un módulo: su título, su avance y un visto si ya aprobó todas las secciones. */
function TarjetaModulo({ modulo, onAbrir }: Readonly<{ modulo: ModuloResumen; onAbrir: () => void }>) {
  const total = modulo.secciones.length;
  const completo = total > 0 && modulo.aprobadas === total;
  return (
    <Pressable
      onPress={onAbrir}
      accessibilityRole="link"
      style={({ pressed }) => [styles.tarjeta, completo && styles.tarjetaCompleta, pressed && styles.tarjetaPresionada]}
    >
      <View style={styles.cabecera}>
        <Text style={styles.titulo}>{modulo.titulo}</Text>
        {completo ? <CheckCircleIcon size={26} color={colors.exito} /> : null}
      </View>
      <Text style={styles.avance}>
        {modulo.aprobadas} de {total} secciones aprobadas
      </Text>
      <BarraProgreso valor={modulo.aprobadas} maximo={total} etiqueta={`Avance de ${modulo.titulo}`} />
    </Pressable>
  );
}

export function CursosScreen() {
  const { modulos } = useOutletContext<ContextoApp>();
  const navigate = useNavigate();

  if (modulos === null) return <ActivityIndicator color={colors.primary} style={styles.cargando} />;

  const grupos = [...new Set(modulos.map((m) => m.grupo))];

  return (
    <View style={styles.contenedor}>
      {grupos.map((grupo) => (
        <View key={grupo} style={styles.grupo}>
          <Text style={styles.grupoTitulo}>{grupo}</Text>
          {modulos
            .filter((m) => m.grupo === grupo)
            .map((m) => (
              <TarjetaModulo key={m.slug} modulo={m} onAbrir={() => navigate(`/modulos/${m.slug}`)} />
            ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", maxWidth: 720, gap: spacing.xl * 1.5, padding: spacing.xl },
  cargando: { padding: spacing.xl },
  grupo: { gap: spacing.lg },
  grupoTitulo: { fontSize: fontSizeGrande.titulo, fontWeight: "800", color: colors.text },
  tarjeta: {
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderBottomWidth: relieve,
    borderColor: colors.borderSoft,
    borderRadius: radios.lg,
  },
  tarjetaCompleta: { borderColor: colors.exito },
  tarjetaPresionada: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  titulo: { flexShrink: 1, fontSize: fontSizeGrande.boton + 3, fontWeight: "800", color: colors.text },
  avance: { fontSize: fontSize.lg, fontWeight: "600", color: colors.textMuted },
});
