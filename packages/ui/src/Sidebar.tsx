/**
 * Menú lateral compartido por web y móvil.
 *
 * Dos comportamientos, un solo componente:
 *
 * - **Escritorio/tablet**: panel fijo a la izquierda. El botón de hamburguesa
 *   lo colapsa y deja el contenido a ancho completo.
 * - **Celular**: cajón que entra por encima del contenido, con un fondo oscuro
 *   detrás. Tocar fuera lo cierra, que es lo que espera el pulgar.
 *
 * El componente no sabe nada de rutas ni de permisos: recibe los ítems ya
 * armados y avisa cuál se tocó. Así la web puede navegar con react-router y
 * móvil con su propio estado, sin duplicar el diseño.
 */

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ArrowRightStartOnRectangleIcon, CheckCircleIcon, XMarkIcon } from "react-native-heroicons/outline";
import { Avatar } from "./Avatar";
import { colors, fontSize, iconSize, radios, radius, spacing } from "./tokens";

export const ANCHO_SIDEBAR = 264;

export interface ItemSidebar {
  clave: string;
  label: string;
  /** Un icono de heroicons (o cualquier componente que acepte size/color). */
  Icono: (props: { size?: number; color?: string }) => ReactNode;
  activo?: boolean;
  onPress: () => void;
  /** Submenú: se muestra debajo mientras el ítem está activo. */
  hijos?: ItemSidebar[];
  /** Marca al final del ítem: un visto si está completo, un punto si está en curso. */
  marca?: MarcaItem;
}

export type MarcaItem = "completo" | "en_curso";

export interface SeccionSidebar {
  /** Título gris de la sección. Sin título, el grupo va sin encabezado. */
  titulo?: string;
  items: ItemSidebar[];
}

export interface SidebarProps {
  abierto: boolean;
  onCerrar: () => void;
  /** `true` en celular: se pinta como cajón con fondo, no como panel fijo. */
  comoCajon: boolean;
  marca: string;
  secciones: SeccionSidebar[];
  pie?: ReactNode;
}

export function Sidebar({ abierto, onCerrar, comoCajon, marca, secciones, pie }: Readonly<SidebarProps>) {
  const desplazamiento = useRef(new Animated.Value(abierto ? 0 : -ANCHO_SIDEBAR)).current;

  useEffect(() => {
    Animated.timing(desplazamiento, {
      toValue: abierto ? 0 : -ANCHO_SIDEBAR,
      duration: 180,
      easing: Easing.out(Easing.ease),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [abierto, desplazamiento]);

  if (!comoCajon && !abierto) return null;

  const panel = (
    <Animated.View
      style={[
        styles.panel,
        comoCajon && styles.panelCajon,
        comoCajon && { transform: [{ translateX: desplazamiento }] },
      ]}
    >
      <View style={styles.encabezado}>
        <Text style={styles.marca}>{marca}</Text>
        <Pressable
          onPress={onCerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
          hitSlop={8}
          style={styles.botonCerrar}
        >
          <XMarkIcon size={iconSize.md} color={colors.textMuted} />
        </Pressable>
      </View>

      <ScrollView style={styles.lista} contentContainerStyle={styles.listaContenido}>
        {secciones.map((seccion, i) => (
          <View key={seccion.titulo ?? `seccion-${i}`} style={styles.seccion}>
            {seccion.titulo && <Text style={styles.tituloSeccion}>{seccion.titulo}</Text>}
            {seccion.items.map((item) => (
              <Item key={item.clave} item={item} />
            ))}
          </View>
        ))}
      </ScrollView>

      {pie ? <View style={styles.pie}>{pie}</View> : null}
    </Animated.View>
  );

  if (!comoCajon) return panel;

  return (
    <View style={styles.contenedorCajon} pointerEvents={abierto ? "auto" : "none"}>
      {abierto && (
        <Pressable
          style={styles.fondo}
          onPress={onCerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        />
      )}
      {panel}
    </View>
  );
}

/** Pie del menú: quién está conectado y cómo salir. Presentacional: recibe los
 * textos ya resueltos, no toca el contexto de autenticación.
 *
 * Con `onEditarPerfil`, el avatar y el nombre pasan a ser el acceso al perfil
 * propio — es donde la gente ya busca sus datos. Sin él, la fila se queda
 * como un rótulo, sin invitar a tocar algo que no hace nada. */
export function PieUsuario({
  nombre,
  detalle,
  fotoUrl,
  onLogout,
  onEditarPerfil,
}: Readonly<{
  nombre: string;
  detalle?: string;
  fotoUrl?: string | null;
  onLogout: () => void;
  onEditarPerfil?: () => void;
}>) {
  const identidad = (
    <>
      <Avatar nombre={nombre} fotoUrl={fotoUrl} />
      <View style={pieStyles.textos}>
        <Text style={pieStyles.nombre} numberOfLines={1}>
          {nombre}
        </Text>
        {detalle ? (
          <Text style={pieStyles.detalle} numberOfLines={1}>
            {detalle}
          </Text>
        ) : null}
      </View>
    </>
  );

  return (
    <View style={pieStyles.fila}>
      {onEditarPerfil ? (
        <Pressable
          onPress={onEditarPerfil}
          accessibilityRole="button"
          accessibilityLabel="Editar mi perfil"
          style={({ pressed }) => [pieStyles.identidad, pressed && pieStyles.identidadPresionada]}
        >
          {identidad}
        </Pressable>
      ) : (
        <View style={pieStyles.identidad}>{identidad}</View>
      )}
      <Pressable onPress={onLogout} accessibilityRole="button" hitSlop={8} style={pieStyles.botonSalir}>
        <ArrowRightStartOnRectangleIcon size={iconSize.sm} color={colors.error} />
        <Text style={pieStyles.salir}>Salir</Text>
      </Pressable>
    </View>
  );
}

const pieStyles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  identidad: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius,
    padding: spacing.xs,
    marginLeft: -spacing.xs,
  },
  identidadPresionada: { backgroundColor: colors.primarySoft },
  textos: { flex: 1 },
  nombre: { fontSize: fontSize.md, fontWeight: "600", color: colors.text },
  detalle: { fontSize: fontSize.sm, color: colors.textMuted },
  botonSalir: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  salir: { fontSize: fontSize.sm, fontWeight: "600", color: colors.error },
});

function Marca({ marca }: Readonly<{ marca?: MarcaItem }>) {
  if (marca === "completo") {
    return (
      <View accessibilityLabel="Completo">
        <CheckCircleIcon size={iconSize.md} color={colors.exito} />
      </View>
    );
  }
  if (marca === "en_curso") return <View accessibilityLabel="En curso" style={styles.punto} />;
  return null;
}

function Item({ item, nivel = 0 }: Readonly<{ item: ItemSidebar; nivel?: number }>) {
  const { Icono, label, activo, onPress, hijos } = item;
  const color = activo ? colors.text : colors.textMuted;
  const sangria = nivel > 0 ? { marginLeft: spacing.xl + spacing.sm } : undefined;

  return (
    <>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: activo, expanded: hijos?.length ? activo : undefined }}
        style={[styles.item, nivel > 0 && styles.subitem, sangria, activo && styles.itemActivo]}
      >
        {nivel === 0 && <Icono size={iconSize.md} color={activo ? colors.primary : colors.textMuted} />}
        <Text
          style={[styles.itemLabel, nivel > 0 && styles.subitemLabel, { color }, activo && styles.itemLabelActivo]}
          numberOfLines={2}
        >
          {label}
        </Text>
        <Marca marca={item.marca} />
      </Pressable>
      {activo && hijos?.length ? (
        <View style={styles.hijos}>
          {hijos.map((h) => (
            <Item key={h.clave} item={h} nivel={nivel + 1} />
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hijos: { gap: 2 },
  subitem: { paddingVertical: spacing.xs + 2 },
  subitemLabel: { fontSize: fontSize.md },
  contenedorCajon: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    flexDirection: "row",
  },
  fondo: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
  },
  panel: {
    width: ANCHO_SIDEBAR,
    backgroundColor: colors.background,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  panelCajon: {
    height: "100%",
    shadowColor: colors.sombra,
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 2, height: 0 },
    elevation: 16,
    paddingTop: "env(safe-area-inset-top)" as unknown as number,
  },
  encabezado: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  marca: { fontSize: fontSize.xl, fontWeight: "800", color: colors.text },
  botonCerrar: { padding: spacing.xs },
  lista: { flex: 1 },
  listaContenido: { paddingHorizontal: spacing.sm, paddingBottom: spacing.lg, gap: spacing.lg },
  seccion: { gap: 2 },
  tituloSeccion: {
    fontSize: fontSize.xs,
    fontWeight: "600",
    color: colors.textMuted,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radios.md,
    borderWidth: 2,
    borderColor: "transparent",
  },
  itemActivo: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  itemLabel: { flex: 1, fontSize: fontSize.md },
  punto: { width: 8, height: 8, marginHorizontal: 4, borderRadius: 4, backgroundColor: colors.primary },
  itemLabelActivo: { fontWeight: "600" },
  pie: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    paddingBottom: "max(8px, env(safe-area-inset-bottom))" as unknown as number,
  },
});
