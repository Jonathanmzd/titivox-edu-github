/**
 * Parte 2 de cada sección, la explicación: la pinta a partir de los bloques
 * que trae la semilla de la sección. No sabe de qué trata la sección:
 * cada bloque trae su tipo (texto, lista, tarjeta, ejemplos, trampa) y su
 * contenido, y aquí sólo se dibuja.
 *
 * En los textos, lo que va entre `**dobles asteriscos**` sale en negrita.
 */

import type { BloqueVista } from "@titivox-edu/api";
import { BotonVoz, colors, fontSize, fontSizeGrande, radios, spacing } from "@titivox-edu/ui";
import { StyleSheet, Text, View } from "react-native";
import { Tarjeta } from "./componentes";

interface Linea {
  etiqueta: string;
  texto: string;
}
interface Ejemplo {
  en: string;
  es: string;
}
interface Par {
  es?: string;
  mal: string;
  bien: string;
}

function ConNegrita({ texto, estilo }: Readonly<{ texto: string; estilo?: object }>) {
  return (
    <Text style={[styles.texto, estilo]}>
      {texto.split("**").map((trozo, i) => (
        <Text key={`${i}-${trozo}`} style={i % 2 === 1 ? styles.negrita : undefined}>
          {trozo}
        </Text>
      ))}
    </Text>
  );
}

function BloqueDeTexto({ bloque }: Readonly<{ bloque: BloqueVista }>) {
  const parrafos = (bloque.contenido.parrafos as string[] | undefined) ?? [];
  return (
    <Tarjeta titulo={bloque.titulo}>
      {parrafos.map((p) => (
        <ConNegrita key={p} texto={p} />
      ))}
    </Tarjeta>
  );
}

function BloqueDeLista({ bloque }: Readonly<{ bloque: BloqueVista }>) {
  const items = (bloque.contenido.items as string[] | undefined) ?? [];
  return (
    <Tarjeta titulo={bloque.titulo}>
      {items.map((item) => (
        <ConNegrita key={item} texto={`•  ${item}`} />
      ))}
    </Tarjeta>
  );
}

function BloqueDeTarjeta({ bloque }: Readonly<{ bloque: BloqueVista }>) {
  const lineas = (bloque.contenido.lineas as Linea[] | undefined) ?? [];
  return (
    <Tarjeta titulo={bloque.titulo}>
      {lineas.map((l) => (
        <View key={l.etiqueta} style={styles.linea}>
          <Text style={styles.etiqueta}>{l.etiqueta}</Text>
          <Text style={styles.texto}>{l.texto}</Text>
        </View>
      ))}
    </Tarjeta>
  );
}

function BloqueDeEjemplos({ bloque }: Readonly<{ bloque: BloqueVista }>) {
  const items = (bloque.contenido.items as Ejemplo[] | undefined) ?? [];
  const nota = bloque.contenido.nota as string | undefined;
  return (
    <Tarjeta titulo={bloque.titulo}>
      {items.map((e) => (
        <View key={e.en} style={styles.ejemplo}>
          <View style={styles.textos}>
            <Text style={styles.ingles}>{e.en}</Text>
            <Text style={styles.espanol}>{e.es}</Text>
          </View>
          <BotonVoz texto={e.en} />
        </View>
      ))}
      {nota ? <Text style={styles.nota}>{nota}</Text> : null}
    </Tarjeta>
  );
}

function BloqueDeTrampa({ bloque }: Readonly<{ bloque: BloqueVista }>) {
  const pares = (bloque.contenido.pares as Par[] | undefined) ?? [];
  return (
    <View style={styles.trampa}>
      <Text style={styles.trampaTitulo}>{bloque.titulo}</Text>
      <ConNegrita texto={String(bloque.contenido.texto ?? "")} />
      {pares.map((p) => (
        <View key={p.mal} style={styles.par}>
          {p.es ? <Text style={styles.espanol}>{p.es}</Text> : null}
          <Text style={[styles.texto, styles.mal]}>✗  {p.mal}</Text>
          <Text style={[styles.texto, styles.bien]}>✓  {p.bien}</Text>
        </View>
      ))}
    </View>
  );
}

const BLOQUES = {
  texto: BloqueDeTexto,
  lista: BloqueDeLista,
  tarjeta: BloqueDeTarjeta,
  ejemplos: BloqueDeEjemplos,
  trampa: BloqueDeTrampa,
} as const;

export function Explicacion({ bloques }: Readonly<{ bloques: BloqueVista[] }>) {
  if (bloques.length === 0) {
    return <Text style={styles.espanol}>Esta sección todavía no tiene explicación.</Text>;
  }
  return (
    <View style={styles.contenedor}>
      {bloques.map((b, i) => {
        const Bloque = BLOQUES[b.tipo];
        return Bloque ? <Bloque key={`${i}-${b.titulo}`} bloque={b} /> : null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", gap: spacing.lg },
  linea: { gap: 2 },
  etiqueta: { fontSize: fontSize.sm, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase" },
  texto: { fontSize: fontSizeGrande.boton, color: colors.text, lineHeight: 22 },
  negrita: { fontWeight: "700", color: colors.primaryOscuro },
  ejemplo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  textos: { flexShrink: 1, gap: 2 },
  ingles: { fontSize: fontSizeGrande.boton + 1, fontWeight: "700", color: colors.primaryOscuro },
  espanol: { fontSize: fontSize.xl, color: colors.textMuted },
  nota: {
    fontSize: fontSize.md,
    color: colors.avisoTexto,
    backgroundColor: colors.avisoFondo,
    borderRadius: radios.lg,
    padding: spacing.md,
  },
  trampa: {
    width: "100%",
    gap: spacing.sm,
    backgroundColor: colors.avisoFondo,
    borderWidth: 1,
    borderColor: colors.avisoBorde,
    borderRadius: radios.lg,
    padding: spacing.lg,
  },
  trampaTitulo: { fontSize: fontSizeGrande.boton + 2, fontWeight: "700", color: colors.avisoTexto },
  par: { gap: 2, paddingTop: spacing.sm },
  mal: { color: colors.error, fontWeight: "700" },
  bien: { color: colors.exitoOscuro, fontWeight: "700" },
});
