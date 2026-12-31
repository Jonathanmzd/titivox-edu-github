/**
 * Cascarón de la app. Se adapta al dispositivo:
 *
 * - **Celular**: sin menú lateral. Abajo, una barra de pestañas (Aprender,
 *   Cursos y Perfil); arriba, una barra fina con el módulo, que lleva a la
 *   lista de cursos.
 * - **Tablet y escritorio**: menú lateral con los mismos destinos, que la
 *   hamburguesa colapsa. El pie muestra al estudiante y lleva al
 *   perfil. Las secciones de cada módulo ya no cuelgan del menú: las
 *   muestra el camino del módulo.
 * - **Sesión de práctica**: modo enfoque. Sin menú ni barras: el ejercicio
 *   ocupa toda la pantalla.
 *
 * Las pantallas reciben `modulos` y `recargarModulos` por el `Outlet`, para
 * pedir el avance otra vez cuando el estudiante aprueba algo.
 */

import { cursosApi, type ModuloResumen } from "@titivox-edu/api";
import { useAuth } from "@titivox-edu/core";
import {
  BarraInferior,
  PieUsuario,
  Sidebar,
  colors,
  fontSize,
  fontSizeGrande,
  iconSize,
  spacing,
  useEsCelular,
  type ItemBarraInferior,
  type SeccionSidebar,
} from "@titivox-edu/ui";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Bars3Icon,
  BookOpenIcon,
  ChevronDownIcon,
  HomeIcon,
  UserCircleIcon,
} from "react-native-heroicons/outline";
import { Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import { InstalarApp } from "../components/InstalarApp";
import { moduloActual } from "../screens/modulos/Inicio";

const RUTA_DE_MODULOS = "/modulos/";
const RUTA_DE_LA_SESION = "/modulos/:modulo/:seccion/leccion/:leccion";

/** Lo que el cascarón comparte con las pantallas por el `Outlet`. */
export interface ContextoApp {
  modulos: ModuloResumen[] | null;
  recargarModulos: () => void;
}

export function AppShell() {
  const { estudiante, logout } = useAuth();
  const esCelular = useEsCelular();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const enSesion = useMatch(RUTA_DE_LA_SESION) !== null;

  const [abierto, setAbierto] = useState(true);
  const [modulos, setModulos] = useState<ModuloResumen[] | null>(null);

  const recargarModulos = useCallback(() => {
    cursosApi
      .listar()
      .then(setModulos)
      .catch(() => setModulos((actuales) => actuales ?? []));
  }, []);

  useEffect(recargarModulos, [recargarModulos]);

  const contexto: ContextoApp = { modulos, recargarModulos };

  if (enSesion) {
    return (
      <View style={styles.contenedorEstudio}>
        <Outlet context={contexto} />
      </View>
    );
  }

  const aprender = moduloActual(modulos ?? []);
  const rutaAprender = aprender ? `${RUTA_DE_MODULOS}${aprender.slug}` : "/cursos";
  const enModulos = pathname.startsWith(RUTA_DE_MODULOS);
  const enCursos = pathname.startsWith("/cursos");
  const enPerfil = pathname.startsWith("/perfil");

  const destinos = [
    { clave: "aprender", label: "Aprender", Icono: HomeIcon, activo: enModulos, onPress: () => navigate(rutaAprender) },
    { clave: "cursos", label: "Cursos", Icono: BookOpenIcon, activo: enCursos, onPress: () => navigate("/cursos") },
    { clave: "perfil", label: "Perfil", Icono: UserCircleIcon, activo: enPerfil, onPress: () => navigate("/perfil") },
  ];

  const secciones: SeccionSidebar[] = [{ items: destinos }];

  const moduloDeLaRuta = (modulos ?? []).find((m) => pathname.startsWith(`${RUTA_DE_MODULOS}${m.slug}`));
  const titulo = enPerfil
    ? "Mi perfil"
    : enCursos
      ? "Cursos"
      : (moduloDeLaRuta?.titulo ?? "");
  const nombre = estudiante ? `${estudiante.nombres} ${estudiante.apellidos}` : "";
  const estudio = !enPerfil;

  const barraInferior: ItemBarraInferior[] = destinos;

  return (
    <View style={[styles.contenedor, estudio && styles.contenedorEstudio]}>
      <View style={styles.fila}>
        {esCelular ? null : (
          <Sidebar
            abierto={abierto}
            onCerrar={() => setAbierto(false)}
            comoCajon={false}
            marca="Titivox Edu"
            secciones={secciones}
            pie={
              <PieUsuario
                nombre={nombre || (estudiante?.email ?? "")}
                detalle={estudiante?.email}
                onLogout={() => void logout()}
                onEditarPerfil={() => navigate("/perfil")}
              />
            }
          />
        )}

        <View style={styles.columna}>
          <InstalarApp />

          <View style={styles.barra}>
            {esCelular ? null : (
              <Pressable
                onPress={() => setAbierto((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={abierto ? "Ocultar menú" : "Mostrar menú"}
                hitSlop={8}
                style={styles.hamburguesa}
              >
                <Bars3Icon size={iconSize.lg} color={colors.text} />
              </Pressable>
            )}
            {esCelular && enModulos && moduloDeLaRuta ? (
              <Pressable
                onPress={() => navigate("/cursos")}
                accessibilityRole="button"
                accessibilityLabel="Cambiar de curso"
                style={styles.selectorDeCurso}
              >
                <Text style={styles.tituloGrande}>{titulo}</Text>
                <ChevronDownIcon size={iconSize.md} color={colors.text} />
              </Pressable>
            ) : (
              <Text style={esCelular ? styles.tituloGrande : styles.titulo}>{titulo}</Text>
            )}
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.main}>
            <Outlet context={contexto} />
          </ScrollView>

          {esCelular ? <BarraInferior items={barraInferior} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, minHeight: "100dvh" as unknown as number, backgroundColor: colors.surfaceMuted },
  contenedorEstudio: { backgroundColor: colors.background },
  fila: { flex: 1, flexDirection: "row" },
  columna: { flex: 1, minWidth: 0 },
  barra: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    paddingTop: "max(8px, env(safe-area-inset-top))" as unknown as number,
    backgroundColor: colors.background,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderSoft,
  },
  hamburguesa: { padding: spacing.xs },
  selectorDeCurso: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  titulo: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  tituloGrande: { fontSize: fontSizeGrande.boton + 2, fontWeight: "800", color: colors.text },
  scroll: { flex: 1 },
  main: { width: "100%", maxWidth: 1100, alignSelf: "center", alignItems: "center" },
});
