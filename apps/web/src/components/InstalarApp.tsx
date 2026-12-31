/**
 * Invitación a instalar la PWA.
 *
 * Chrome/Edge/Android disparan `beforeinstallprompt` y dejan lanzar el diálogo
 * nativo. iOS **no** implementa ese evento: ahí la única vía es "Compartir →
 * Agregar a inicio", así que se explica con palabras en vez de ofrecer un
 * botón que no haría nada.
 *
 * Sólo aparece en celular: en escritorio instalar una PWA es un caso de uso
 * mucho más raro y no vale interrumpir por eso.
 */

import { Button, colors, fontSize, iconSize, spacing, useDispositivo } from "@titivox-edu/ui";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowDownTrayIcon, XMarkIcon } from "react-native-heroicons/outline";

interface PromptInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const CLAVE_DESCARTADO = "titivox-edu:instalacion-descartada";

function yaEstaInstalada(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function esIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function InstalarApp() {
  const dispositivo = useDispositivo();
  const [prompt, setPrompt] = useState<PromptInstalacion | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (yaEstaInstalada()) return;
    try {
      if (localStorage.getItem(CLAVE_DESCARTADO)) return;
    } catch {
    }

    if (esIOS()) {
      setVisible(true);
      return;
    }

    const alPoderInstalar = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptInstalacion);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", alPoderInstalar);
    return () => window.removeEventListener("beforeinstallprompt", alPoderInstalar);
  }, []);

  function descartar() {
    setVisible(false);
    try {
      localStorage.setItem(CLAVE_DESCARTADO, "1");
    } catch {
    }
  }

  async function instalar() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setVisible(false);
    else descartar();
  }

  if (!visible || dispositivo !== "celular") return null;

  return (
    <View style={styles.barra}>
      <ArrowDownTrayIcon size={iconSize.md} color={colors.primaryText} />
      <View style={styles.texto}>
        <Text style={styles.titulo}>Instalá la app</Text>
        <Text style={styles.detalle}>
          {esIOS()
            ? "Tocá Compartir y elegí “Agregar a inicio”."
            : "Se abre a pantalla completa, sin la barra del navegador."}
        </Text>
      </View>
      {!esIOS() && <Button label="Instalar" Icono={ArrowDownTrayIcon} variant="secondary" onPress={() => void instalar()} />}
      <Pressable onPress={descartar} accessibilityLabel="Descartar" hitSlop={8}>
        <XMarkIcon size={iconSize.md} color={colors.primaryText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  texto: { flex: 1 },
  titulo: { color: colors.primaryText, fontWeight: "700", fontSize: fontSize.md },
  detalle: { color: colors.primaryText, fontSize: fontSize.sm, opacity: 0.9 },
});
