/**
 * Rutas de la app. Sin sesión, sólo entrar. Con sesión: los módulos de estudio
 * y el perfil, dentro del `AppShell`.
 *
 * Al entrar, y en cualquier ruta que no exista, se va al inicio (`Inicio`),
 * que lleva a la sección que el estudiante está cursando.
 */

import { useAuth } from "@titivox-edu/core";
import { colors } from "@titivox-edu/ui";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/AppShell";
import { LoginScreen } from "./screens/LoginScreen";
import { CursosScreen } from "./screens/modulos/CursosScreen";
import { Inicio } from "./screens/modulos/Inicio";
import { ModuloIndice } from "./screens/modulos/ModuloIndice";
import { SeccionScreen } from "./screens/modulos/SeccionScreen";
import { SesionLeccion } from "./screens/modulos/SesionLeccion";
import { PerfilScreen } from "./screens/PerfilScreen";

export function App() {
  const { autenticado, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={styles.cargando}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!autenticado) {
    return (
      <Routes>
        <Route path="/" element={<LoginScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/cursos" element={<CursosScreen />} />
        <Route path="/modulos/:modulo" element={<ModuloIndice />} />
        <Route path="/modulos/:modulo/:seccion" element={<SeccionScreen />} />
        <Route path="/modulos/:modulo/:seccion/leccion/:leccion" element={<SesionLeccion />} />
        <Route path="/perfil" element={<PerfilScreen />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const styles = StyleSheet.create({
  cargando: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh" as unknown as number,
  },
});
