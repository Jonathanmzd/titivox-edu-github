/**
 * Una sección de un módulo, con las migas "A1 Elementary / S1 Verbo to be"
 * arriba (el módulo lleva al camino de sus secciones) y dos partes: practicar
 * y la explicación. Todo sale del contenido publicado; la pantalla no
 * sabe qué enseña la sección.
 *
 * «Practicar» lista las lecciones como tarjetas grandes: cada una dice cómo
 * va el estudiante y lo lleva a la sesión de práctica
 * (`/modulos/:modulo/:seccion/leccion/:leccion`), donde se piden los
 * ejercicios. La parte elegida está en la URL (`?parte=explicacion`): se puede
 * recargar, volver atrás y compartir el enlace.
 *
 * Cuando la sección está aprobada aparece el aviso con el botón a la
 * siguiente sin aprobar. Ninguna sección se bloquea: el aviso recomienda, no
 * obliga.
 */

import {
  ApiError,
  cursosApi,
  type EstadoSeccion,
  type LeccionVista,
  type SeccionResumen,
  type SeccionVista,
  type TipoLeccion,
} from "@titivox-edu/api";
import {
  BarraProgreso,
  Button,
  Migas,
  colors,
  fontSize,
  fontSizeGrande,
  radios,
  relieve,
  spacing,
  type IconoBoton,
} from "@titivox-edu/ui";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  LanguageIcon,
  MagnifyingGlassIcon,
  PlayIcon,
  PuzzlePieceIcon,
  Squares2X2Icon,
} from "react-native-heroicons/outline";
import { Navigate, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import type { ContextoApp } from "../../layout/AppShell";
import { Explicacion } from "./Explicacion";

type Parte = "practica" | "explicacion";

const PARTES: ReadonlyArray<{ clave: Parte; label: string }> = [
  { clave: "practica", label: "Practicar" },
  { clave: "explicacion", label: "Explicación" },
];

const ICONO_DE: Record<TipoLeccion, IconoBoton> = {
  hueco: PuzzlePieceIcon,
  bloques: Squares2X2Icon,
  error: MagnifyingGlassIcon,
  traduccion: LanguageIcon,
};

/** Una lección: su tipo, su regla, cómo va el estudiante y el botón para entrar. */
function TarjetaLeccion({ leccion, onAbrir }: Readonly<{ leccion: LeccionVista; onAbrir: () => void }>) {
  const Icono = ICONO_DE[leccion.tipo];
  const mejor = leccion.mejor_total ? `Mejor tanda: ${leccion.mejor_aciertos}/${leccion.mejor_total}` : null;
  return (
    <View style={[styles.leccion, leccion.aprobada && styles.leccionAprobada]}>
      <View style={styles.leccionCabecera}>
        <View style={[styles.leccionIcono, leccion.aprobada && styles.leccionIconoAprobado]}>
          <Icono size={26} color={colors.primaryText} />
        </View>
        <View style={styles.leccionTextos}>
          <Text style={styles.leccionTitulo}>{leccion.titulo}</Text>
          {leccion.aprobada ? (
            <View style={styles.fila}>
              <CheckCircleIcon size={18} color={colors.exito} />
              <Text style={styles.leccionAprobadaTexto}>Aprobada</Text>
            </View>
          ) : mejor ? (
            <Text style={styles.ayuda}>{mejor}</Text>
          ) : null}
        </View>
      </View>
      {leccion.regla ? <Text style={styles.regla}>{leccion.regla}</Text> : null}
      <Button
        label={leccion.aprobada || mejor ? "Repetir" : "Empezar"}
        Icono={PlayIcon}
        onPress={onAbrir}
        variant={leccion.aprobada ? "secondary" : "primary"}
        tamano="grande"
        bloque
      />
    </View>
  );
}

/** La sección aprobada y, si queda alguna sin aprobar, el botón para ir a ella. */
function SeccionAprobada({
  siguiente,
  onSiguiente,
}: Readonly<{ siguiente: SeccionResumen | null; onSiguiente: () => void }>) {
  return (
    <View style={styles.aprobada}>
      <View style={styles.fila}>
        <CheckCircleIcon size={26} color={colors.exito} />
        <Text style={styles.aprobadaTexto}>Ya aprobaste esta sección.</Text>
      </View>
      {siguiente ? (
        <Button
          label={`Siguiente: ${siguiente.nombre_corto} ${siguiente.titulo}`}
          Icono={ArrowRightIcon}
          onPress={onSiguiente}
          variant="exito"
          tamano="grande"
          iconoAlFinal
          bloque
        />
      ) : (
        <Text style={styles.ayuda}>Aprobaste todas las secciones del módulo.</Text>
      )}
    </View>
  );
}

const estadoLegible = (estado: EstadoSeccion) => (estado === "aprobada" ? "Sección aprobada" : null);

export function SeccionScreen() {
  const { modulo: moduloSlug = "", seccion: seccionSlug = "" } = useParams();
  const { modulos } = useOutletContext<ContextoApp>();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [seccion, setSeccion] = useState<SeccionVista | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parte: Parte = params.get("parte") === "explicacion" ? "explicacion" : "practica";

  useEffect(() => {
    let vigente = true;
    setSeccion(null);
    setError(null);
    cursosApi
      .seccion(moduloSlug, seccionSlug)
      .then((s) => vigente && setSeccion(s))
      .catch((e) => {
        if (!vigente) return;
        setError(e instanceof ApiError && e.status === 404 ? "Esta sección ya no está disponible." : "No se pudo cargar la sección.");
      });
    return () => {
      vigente = false;
    };
  }, [moduloSlug, seccionSlug]);

  if (modulos !== null && !modulos.some((m) => m.slug === moduloSlug)) return <Navigate to="/perfil" replace />;

  const irAlModulo = () => navigate(`/modulos/${moduloSlug}`);
  const tituloDelModulo = modulos?.find((m) => m.slug === moduloSlug)?.titulo ?? "";

  if (error) {
    return (
      <View style={styles.contenedor}>
        <Migas tramos={[{ label: tituloDelModulo, onPress: irAlModulo }, { label: "Sección" }]} />
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }
  if (!seccion) return <ActivityIndicator color={colors.primary} style={styles.cargando} />;

  const aprobadas = seccion.lecciones.filter((l) => l.aprobada).length;

  return (
    <View style={styles.contenedor}>
      <Migas
        tramos={[
          { label: seccion.modulo_titulo, onPress: irAlModulo },
          { label: `${seccion.nombre_corto} ${seccion.titulo}` },
        ]}
      />

      <View style={styles.banner}>
        <Text style={styles.bannerCodigo}>{seccion.nombre_corto}</Text>
        <Text style={styles.bannerTitulo}>{seccion.titulo}</Text>
      </View>
      {seccion.descripcion ? <Text style={styles.descripcion}>{seccion.descripcion}</Text> : null}
      {seccion.lecciones.length > 0 ? (
        <View style={styles.avance}>
          <Text style={styles.avanceTexto}>
            {aprobadas} de {seccion.lecciones.length} lecciones aprobadas
            {estadoLegible(seccion.estado) ? ` · ${estadoLegible(seccion.estado)}` : ""}
          </Text>
          <BarraProgreso valor={aprobadas} maximo={seccion.lecciones.length} etiqueta="Lecciones aprobadas" />
        </View>
      ) : null}

      <View style={styles.selector}>
        {PARTES.map((p) => (
          <Pressable
            key={p.clave}
            onPress={() => setParams(p.clave === "practica" ? {} : { parte: p.clave }, { replace: true })}
            accessibilityRole="tab"
            accessibilityState={{ selected: parte === p.clave }}
            style={[styles.opcion, parte === p.clave && styles.opcionActiva]}
          >
            <Text style={[styles.opcionTexto, parte === p.clave && styles.opcionTextoActiva]}>{p.label}</Text>
          </Pressable>
        ))}
      </View>

      {parte === "practica" ? (
        <View style={styles.lecciones}>
          {seccion.lecciones.length === 0 ? (
            <Text style={styles.descripcion}>Esta sección todavía no tiene lecciones.</Text>
          ) : null}
          {seccion.lecciones.map((l) => (
            <TarjetaLeccion
              key={l.slug}
              leccion={l}
              onAbrir={() => navigate(`/modulos/${moduloSlug}/${seccion.slug}/leccion/${l.slug}`)}
            />
          ))}
          {seccion.estado === "aprobada" ? (
            <SeccionAprobada
              siguiente={seccion.siguiente}
              onSiguiente={() => seccion.siguiente && navigate(`/modulos/${moduloSlug}/${seccion.siguiente.slug}`)}
            />
          ) : null}
        </View>
      ) : (
        <Explicacion bloques={seccion.explicacion} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", maxWidth: 720, gap: spacing.xl, padding: spacing.xl },
  cargando: { padding: spacing.xl },
  fila: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  descripcion: { fontSize: fontSizeGrande.boton, color: colors.textMuted },
  ayuda: { fontSize: fontSize.lg, color: colors.textMuted },
  error: { fontSize: fontSize.lg, color: colors.error },
  banner: {
    gap: spacing.xs,
    padding: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radios.lg,
    borderBottomWidth: relieve,
    borderBottomColor: colors.primaryOscuro,
  },
  bannerCodigo: { fontSize: fontSizeGrande.boton, fontWeight: "800", color: colors.primaryText, letterSpacing: 1 },
  bannerTitulo: { fontSize: fontSizeGrande.titulo, fontWeight: "800", color: colors.primaryText },
  avance: { gap: spacing.md },
  avanceTexto: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  selector: {
    flexDirection: "row",
    padding: spacing.xs,
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.borderSoft,
    borderRadius: radios.md,
  },
  opcion: { flex: 1, alignItems: "center", paddingVertical: spacing.lg, borderRadius: radios.sm },
  opcionActiva: { backgroundColor: colors.primary },
  opcionTexto: { fontSize: fontSizeGrande.boton, fontWeight: "700", color: colors.textMuted },
  opcionTextoActiva: { color: colors.primaryText },
  lecciones: { gap: spacing.xl },
  leccion: {
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderBottomWidth: relieve,
    borderColor: colors.borderSoft,
    borderRadius: radios.lg,
  },
  leccionAprobada: { borderColor: colors.exito },
  leccionCabecera: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  leccionIcono: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: radios.pill,
    borderBottomWidth: relieve,
    borderBottomColor: colors.primaryOscuro,
  },
  leccionIconoAprobado: { backgroundColor: colors.exito, borderBottomColor: colors.exitoOscuro },
  leccionTextos: { flex: 1, gap: spacing.xs },
  leccionTitulo: { fontSize: fontSizeGrande.boton + 3, fontWeight: "800", color: colors.text },
  leccionAprobadaTexto: { fontSize: fontSize.lg, fontWeight: "700", color: colors.exitoOscuro },
  regla: {
    fontSize: fontSize.xl,
    color: colors.text,
    backgroundColor: colors.primarySoft,
    borderRadius: radios.md,
    padding: spacing.lg,
  },
  aprobada: {
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.exitoSoft,
    borderWidth: 2,
    borderColor: colors.exito,
    borderRadius: radios.lg,
  },
  aprobadaTexto: { fontSize: fontSizeGrande.boton + 3, fontWeight: "800", color: colors.exitoOscuro },
});
