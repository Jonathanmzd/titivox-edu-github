/**
 * Adonde cae el estudiante al entrar: la sección que está cursando, en el
 * módulo que practicó por última vez. Si todavía no practicó nada, la página
 * del primer módulo (con su botón "Empezar"); sin módulos, el perfil.
 */

import type { ModuloResumen } from "@titivox-edu/api";
import { colors, spacing } from "@titivox-edu/ui";
import { ActivityIndicator, StyleSheet } from "react-native";
import { Navigate, useOutletContext } from "react-router-dom";
import type { ContextoApp } from "../../layout/AppShell";

const RUTA_DE_MODULOS = "/modulos/";

/** El módulo con la actividad más reciente; las fechas ISO se ordenan como texto. */
function ultimoPracticado(modulos: ModuloResumen[]): ModuloResumen | undefined {
  return modulos
    .filter((m) => m.ultima_actividad !== null)
    .sort((a, b) => (b.ultima_actividad ?? "").localeCompare(a.ultima_actividad ?? ""))[0];
}

/** El módulo que el estudiante está cursando: el último que practicó o, si no
 * practicó nada, el primero que tenga secciones. */
export function moduloActual(modulos: ModuloResumen[]): ModuloResumen | undefined {
  return ultimoPracticado(modulos) ?? modulos.find((m) => m.secciones.length > 0);
}

/** La ruta a la que cae el estudiante al entrar. */
function destinoAlEntrar(modulos: ModuloResumen[]): string {
  const cursando = ultimoPracticado(modulos);
  if (cursando) {
    return cursando.continuar
      ? `${RUTA_DE_MODULOS}${cursando.slug}/${cursando.continuar}`
      : `${RUTA_DE_MODULOS}${cursando.slug}`;
  }
  const primero = modulos.find((m) => m.secciones.length > 0);
  return primero ? `${RUTA_DE_MODULOS}${primero.slug}` : "/perfil";
}

export function Inicio() {
  const { modulos } = useOutletContext<ContextoApp>();
  if (modulos === null) return <ActivityIndicator color={colors.primary} style={styles.cargando} />;
  return <Navigate to={destinoAlEntrar(modulos)} replace />;
}

const styles = StyleSheet.create({
  cargando: { padding: spacing.xl },
});
