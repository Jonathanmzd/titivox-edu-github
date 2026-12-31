/**
 * El camino de un módulo: un nodo redondo por sección, en zigzag. Es adonde
 * llevan las migas ("A1 Elementary"), la pestaña «Aprender» y la lista de
 * cursos.
 *
 * Arriba, fija al desplazarse, va la cabecera con el avance (cuántas
 * secciones aprobó). Cada nodo dice si la sección está aprobada (verde con
 * visto), es la recomendada (azul, con la burbuja «Continuar»), está en curso
 * o sin empezar. Tocar un nodo abre un globo con el título, la descripción y
 * el botón «Abrir»: todas las secciones se pueden abrir, aprobadas o no.
 * Al cargar, el camino se desplaza hasta la sección recomendada.
 *
 * En una pantalla ancha, a la derecha va la tarjeta «Tu avance» con el botón
 * para seguir.
 */

import type { EstadoSeccion, SeccionResumen } from "@titivox-edu/api";
import {
  BarraProgreso,
  Button,
  colors,
  fontSize,
  fontSizeGrande,
  radios,
  relieve,
  spacing,
  useDispositivo,
} from "@titivox-edu/ui";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowRightIcon, CheckIcon, PlayIcon, StarIcon } from "react-native-heroicons/solid";
import { Navigate, useNavigate, useOutletContext, useParams } from "react-router-dom";
import type { ContextoApp } from "../../layout/AppShell";

const TAMANO_NODO = 72;
const DESPLAZAMIENTOS = [0, 60, 90, 60, 0, -60, -90, -60];

/** Cuánto se corre el nodo hacia un lado, en el patrón que forma el zigzag. */
const desplazamientoDe = (posicion: number) => DESPLAZAMIENTOS[posicion % DESPLAZAMIENTOS.length];

/** El nodo de una sección: su color y su icono dicen en qué estado está. */
function Nodo({
  seccion,
  recomendada,
  abierto,
  onPress,
}: Readonly<{ seccion: SeccionResumen; recomendada: boolean; abierto: boolean; onPress: () => void }>) {
  const estado: EstadoSeccion = seccion.estado;
  const Icono = estado === "aprobada" ? CheckIcon : recomendada ? PlayIcon : StarIcon;
  const iconoClaro = estado !== "sin_empezar" || recomendada;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${seccion.nombre_corto} ${seccion.titulo}`}
      accessibilityState={{ expanded: abierto }}
      style={({ pressed }) => [
        styles.nodo,
        estado === "aprobada" && styles.nodoAprobado,
        estado === "en_curso" && styles.nodoEnCurso,
        recomendada && styles.nodoRecomendado,
        pressed && styles.nodoPresionado,
      ]}
    >
      <Icono size={32} color={iconoClaro ? colors.primaryText : colors.textMuted} />
    </Pressable>
  );
}

/** El globo que se abre al tocar un nodo. */
function Globo({ seccion, onAbrir }: Readonly<{ seccion: SeccionResumen; onAbrir: () => void }>) {
  return (
    <View style={styles.globo}>
      <Text style={styles.globoTitulo}>{seccion.titulo}</Text>
      {seccion.descripcion ? <Text style={styles.globoTexto}>{seccion.descripcion}</Text> : null}
      <Button label="Abrir" Icono={ArrowRightIcon} onPress={onAbrir} tamano="grande" bloque />
    </View>
  );
}

export function ModuloIndice() {
  const { modulo: slug } = useParams();
  const { modulos } = useOutletContext<ContextoApp>();
  const navigate = useNavigate();
  const dispositivo = useDispositivo();
  const [abierta, setAbierta] = useState<string | null>(null);
  const recomendadaRef = useRef<View>(null);

  const modulo = modulos?.find((m) => m.slug === slug);
  const recomendadaSlug = modulo?.continuar ?? null;

  useEffect(() => {
    if (Platform.OS !== "web" || !recomendadaSlug) return;
    const nodo = recomendadaRef.current as unknown as HTMLElement | null;
    nodo?.scrollIntoView?.({ block: "center" });
  }, [recomendadaSlug, slug]);

  if (modulos === null) return <ActivityIndicator color={colors.primary} style={styles.cargando} />;
  if (!modulo) return <Navigate to="/perfil" replace />;

  const total = modulo.secciones.length;
  const continuar = modulo.secciones.find((s) => s.slug === modulo.continuar);
  const empezado = modulo.secciones.some((s) => s.estado !== "sin_empezar");
  const abrir = (s: SeccionResumen) => navigate(`/modulos/${modulo.slug}/${s.slug}`);
  const ancho = dispositivo === "escritorio";

  return (
    <View style={[styles.contenedor, ancho && styles.contenedorAncho]}>
      <View style={styles.camino}>
        <View style={styles.cabecera}>
          <Text style={styles.titulo}>{modulo.titulo}</Text>
          <Text style={styles.avance}>
            {modulo.aprobadas} de {total} secciones
          </Text>
          <BarraProgreso valor={modulo.aprobadas} maximo={total} etiqueta="Secciones aprobadas" />
        </View>

        {total === 0 ? <Text style={styles.vacio}>Este módulo todavía no tiene secciones.</Text> : null}

        <View style={styles.nodos}>
          {modulo.secciones.map((s, i) => {
            const recomendada = s.slug === modulo.continuar;
            return (
              <View
                key={s.slug}
                ref={recomendada ? recomendadaRef : undefined}
                style={[styles.celda, { transform: [{ translateX: desplazamientoDe(i) }] }]}
              >
                {recomendada ? (
                  <View style={styles.burbuja}>
                    <Text style={styles.burbujaTexto}>{empezado ? "Continuar" : "Empezar"}</Text>
                  </View>
                ) : null}
                <Nodo
                  seccion={s}
                  recomendada={recomendada}
                  abierto={abierta === s.slug}
                  onPress={() => setAbierta((actual) => (actual === s.slug ? null : s.slug))}
                />
                <Text style={styles.codigo}>{s.nombre_corto}</Text>
                {abierta === s.slug ? <Globo seccion={s} onAbrir={() => abrir(s)} /> : null}
              </View>
            );
          })}
        </View>
      </View>

      {ancho && total > 0 ? (
        <View style={styles.lateral}>
          <Text style={styles.lateralTitulo}>Tu avance</Text>
          <Text style={styles.avance}>
            {modulo.aprobadas} de {total} secciones aprobadas
          </Text>
          <BarraProgreso valor={modulo.aprobadas} maximo={total} etiqueta="Secciones aprobadas" />
          {continuar ? (
            <Button
              label={`${empezado ? "Continuar" : "Empezar"}: ${continuar.nombre_corto}`}
              Icono={ArrowRightIcon}
              iconoAlFinal
              onPress={() => abrir(continuar)}
              tamano="grande"
              bloque
            />
          ) : (
            <Text style={styles.completo}>¡Aprobaste todo el módulo!</Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", alignItems: "center" },
  contenedorAncho: { flexDirection: "row", alignItems: "flex-start", justifyContent: "center", gap: spacing.xl * 2 },
  cargando: { padding: spacing.xl },
  camino: { width: "100%", maxWidth: 480 },
  cabecera: {
    position: "sticky" as unknown as "absolute",
    top: 0,
    zIndex: 5,
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.background,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderSoft,
  },
  titulo: { fontSize: fontSizeGrande.titulo, fontWeight: "800", color: colors.text },
  avance: { fontSize: fontSize.lg, fontWeight: "600", color: colors.textMuted },
  vacio: { padding: spacing.xl, fontSize: fontSizeGrande.boton, color: colors.textMuted },
  nodos: { alignItems: "center", paddingVertical: spacing.xl * 2, gap: spacing.xl },
  celda: { alignItems: "center", gap: spacing.sm, width: "100%", maxWidth: 320 },
  nodo: {
    width: TAMANO_NODO,
    height: TAMANO_NODO,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.borderSoft,
    borderRadius: radios.pill,
    borderBottomWidth: relieve + 2,
    borderBottomColor: colors.border,
  },
  nodoAprobado: { backgroundColor: colors.exito, borderBottomColor: colors.exitoOscuro },
  nodoEnCurso: { backgroundColor: colors.primary, borderBottomColor: colors.primaryOscuro },
  nodoRecomendado: {
    backgroundColor: colors.primary,
    borderBottomColor: colors.primaryOscuro,
    borderWidth: 6,
    borderColor: colors.primarySoft,
  },
  nodoPresionado: { opacity: 0.85 },
  codigo: { fontSize: fontSize.lg, fontWeight: "800", color: colors.textMuted },
  burbuja: {
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radios.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  burbujaTexto: { fontSize: fontSize.lg, fontWeight: "800", color: colors.primaryOscuro, letterSpacing: 0.5 },
  globo: {
    width: "100%",
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radios.lg,
  },
  globoTitulo: { fontSize: fontSizeGrande.boton + 3, fontWeight: "800", color: colors.text },
  globoTexto: { fontSize: fontSize.xl, color: colors.text },
  lateral: {
    width: 320,
    gap: spacing.lg,
    padding: spacing.xl,
    marginTop: spacing.xl,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderBottomWidth: relieve,
    borderColor: colors.borderSoft,
    borderRadius: radios.lg,
  },
  lateralTitulo: { fontSize: fontSizeGrande.boton + 3, fontWeight: "800", color: colors.text },
  completo: { fontSize: fontSizeGrande.boton, fontWeight: "800", color: colors.exitoOscuro },
});
