/**
 * La sesión de práctica de una lección: un ejercicio por pantalla, a pantalla
 * completa y sin el menú. Arriba van la X para salir, la barra de progreso y
 * la regla rápida; al centro, el ejercicio; abajo, «Comprobar». Al comprobar
 * sube una hoja verde o roja con la respuesta y el botón para seguir.
 *
 * Un ejercicio fallado vuelve al final de la tanda hasta que se resuelve,
 * pero **sólo el primer intento cuenta** para el progreso, igual que antes:
 * al terminar, la sesión anota cuántos acertó así y `practicaApi` decide si
 * la lección (y con ella la sección) queda aprobada. «No lo sé» en la
 * traducción cuenta como fallo.
 *
 * En escritorio, Enter comprueba y continúa, y las teclas 1 a 6 eligen la
 * opción de los ejercicios de elegir.
 */

import {
  ApiError,
  cursosApi,
  practicaApi,
  type LeccionVista,
  type ResultadoGuardado,
  type SeccionVista,
} from "@titivox-edu/api";
import {
  BarraProgreso,
  BotonVoz,
  Button,
  Modal,
  colors,
  fontSize,
  fontSizeGrande,
  HojaInferior,
  radios,
  spacing,
  useEsCelular,
} from "@titivox-edu/ui";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  LightBulbIcon,
  XMarkIcon,
} from "react-native-heroicons/outline";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import type { ContextoApp } from "../../layout/AppShell";
import { CONSIGNA, Ejercicio, corregir, hayRespuesta, opcionesDe, respuestaInicial, type Veredicto } from "./ejercicios";

type Fase = "cargando" | "error" | "vacia" | "jugando" | "resultado";

const MENSAJE_CARGA =
  "No se pudieron cargar los ejercicios. Revisa la conexión e inténtalo otra vez.";

/** El elemento de la web donde cayó la tecla, si lo hay. */
const elementoDe = (nodo: EventTarget | null) => nodo as HTMLElement | null;

/** ¿La tecla cayó en un campo donde se escribe? */
const esCampoDeTexto = (nodo: EventTarget | null) => {
  const etiqueta = elementoDe(nodo)?.tagName;
  return etiqueta === "INPUT" || etiqueta === "TEXTAREA";
};

/** ¿La tecla cayó en un botón? Ahí Enter ya lo maneja el propio botón. */
const esBoton = (nodo: EventTarget | null) => elementoDe(nodo)?.getAttribute?.("role") === "button";

/** El resultado de la tanda: cuántos acertó al primer intento y qué aprobó. */
function ResultadoTanda({
  aciertos,
  total,
  guardado,
  falloAlGuardar,
  siguienteSeccion,
  onReintentarGuardar,
  onOtraTanda,
  onVolver,
  onSiguiente,
}: Readonly<{
  aciertos: number;
  total: number;
  guardado: ResultadoGuardado | null;
  falloAlGuardar: boolean;
  siguienteSeccion: string | null;
  onReintentarGuardar: () => void;
  onOtraTanda: () => void;
  onVolver: () => void;
  onSiguiente: () => void;
}>) {
  const aprobada = guardado?.leccion_aprobada === true;
  return (
    <View style={styles.resultado}>
      <Text style={styles.resultadoTitulo}>
        {guardado?.seccion_aprobada ? "¡Sección aprobada!" : aprobada ? "¡Lección aprobada!" : "Tanda terminada"}
      </Text>
      <Text style={styles.resultadoTexto}>
        Acertaste {aciertos} de {total} al primer intento.
        {aprobada ? "" : " Repite la tanda para aprobar la lección."}
      </Text>
      <BarraProgreso valor={aciertos} maximo={total} alto={16} etiqueta="Aciertos al primer intento" />
      {falloAlGuardar ? (
        <View style={styles.resultadoAcciones}>
          <Text style={styles.error}>No se pudo guardar tu avance. Revisa la conexión.</Text>
          <Button label="Reintentar" Icono={ArrowPathIcon} onPress={onReintentarGuardar} tamano="grande" bloque />
        </View>
      ) : (
        <View style={styles.resultadoAcciones}>
          {guardado?.seccion_aprobada && siguienteSeccion ? (
            <Button
              label={`Siguiente: ${siguienteSeccion}`}
              Icono={ArrowRightIcon}
              iconoAlFinal
              onPress={onSiguiente}
              variant="exito"
              tamano="grande"
              bloque
            />
          ) : null}
          <Button label="Volver a la sección" Icono={ArrowRightIcon} onPress={onVolver} tamano="grande" bloque />
          <Button
            label="Otra tanda"
            Icono={ArrowPathIcon}
            onPress={onOtraTanda}
            variant="secondary"
            tamano="grande"
            bloque
          />
        </View>
      )}
    </View>
  );
}

export function SesionLeccion() {
  const { modulo = "", seccion: seccionSlug = "", leccion: leccionSlug = "" } = useParams();
  const { recargarModulos } = useOutletContext<ContextoApp>();
  const navigate = useNavigate();
  const esCelular = useEsCelular();

  const [seccion, setSeccion] = useState<SeccionVista | null>(null);
  const [fase, setFase] = useState<Fase>("cargando");
  const [aviso, setAviso] = useState(MENSAJE_CARGA);
  const [items, setItems] = useState<readonly unknown[]>([]);
  const [cola, setCola] = useState<number[]>([]);
  const [primeros, setPrimeros] = useState<Record<number, boolean>>({});
  const [respuesta, setRespuesta] = useState<unknown>(null);
  const [veredicto, setVeredicto] = useState<Veredicto | null>(null);
  const [paso, setPaso] = useState(0);
  const [guardado, setGuardado] = useState<ResultadoGuardado | null>(null);
  const [falloAlGuardar, setFalloAlGuardar] = useState(false);
  const [confirmandoSalida, setConfirmandoSalida] = useState(false);
  const [verRegla, setVerRegla] = useState(false);

  const leccion: LeccionVista | undefined = seccion?.lecciones.find((l) => l.slug === leccionSlug);
  const rutaDeLaSeccion = `/modulos/${modulo}/${seccionSlug}`;
  const actual = cola[0];
  const item = actual === undefined ? undefined : items[actual];
  const modalAbierto = confirmandoSalida || verRegla;

  const cargarTanda = useCallback(async () => {
    setFase("cargando");
    setGuardado(null);
    setFalloAlGuardar(false);
    try {
      const respuestaApi = await practicaApi.generar<unknown>(modulo, seccionSlug, leccionSlug);
      setItems(respuestaApi.ejercicios);
      setCola(respuestaApi.ejercicios.map((_, i) => i));
      setPrimeros({});
      setVeredicto(null);
      setPaso((p) => p + 1);
      setFase(respuestaApi.ejercicios.length === 0 ? "vacia" : "jugando");
    } catch (e) {
      setAviso(e instanceof ApiError && e.status === 404 ? "Esta lección ya no está disponible." : MENSAJE_CARGA);
      setFase("error");
    }
  }, [modulo, seccionSlug, leccionSlug]);

  useEffect(() => {
    let vigente = true;
    cursosApi
      .seccion(modulo, seccionSlug)
      .then((s) => {
        if (!vigente) return;
        setSeccion(s);
        void cargarTanda();
      })
      .catch((e) => {
        if (!vigente) return;
        setAviso(e instanceof ApiError && e.status === 404 ? "Esta lección ya no está disponible." : MENSAJE_CARGA);
        setFase("error");
      });
    return () => {
      vigente = false;
    };
  }, [modulo, seccionSlug, cargarTanda]);

  useEffect(() => {
    if (leccion) setRespuesta(respuestaInicial(leccion.tipo));
  }, [leccion, paso]);

  const guardar = useCallback(
    (aciertos: number, total: number) => {
      setFalloAlGuardar(false);
      practicaApi
        .resultado(modulo, seccionSlug, leccionSlug, aciertos, total)
        .then((r) => {
          setGuardado(r);
          recargarModulos();
        })
        .catch(() => setFalloAlGuardar(true));
    },
    [modulo, seccionSlug, leccionSlug, recargarModulos]
  );

  const aciertosDeLaTanda = Object.values(primeros).filter(Boolean).length;

  function comprobar(rendido = false) {
    if (!leccion || actual === undefined || veredicto) return;
    const v = corregir(leccion.tipo, item, respuesta, rendido);
    setVeredicto(v);
    setPrimeros((p) => (actual in p ? p : { ...p, [actual]: v.acierto }));
  }

  function continuar() {
    if (!veredicto || actual === undefined) return;
    const resto = cola.slice(1);
    const siguiente = veredicto.acierto ? resto : [...resto, actual];
    setCola(siguiente);
    setVeredicto(null);
    setPaso((p) => p + 1);
    if (siguiente.length === 0) {
      setFase("resultado");
      guardar(aciertosDeLaTanda, items.length);
    }
  }

  function salir() {
    const hayAvance = fase === "jugando" && Object.keys(primeros).length > 0;
    if (hayAvance) setConfirmandoSalida(true);
    else navigate(rutaDeLaSeccion);
  }

  const alTecla = useRef<(e: KeyboardEvent) => void>(() => undefined);
  alTecla.current = (e) => {
    if (fase !== "jugando" || modalAbierto || !leccion) return;
    if (e.key === "Enter") {
      if (esBoton(e.target)) return;
      e.preventDefault();
      if (veredicto) continuar();
      else if (hayRespuesta(leccion.tipo, item, respuesta)) comprobar();
      return;
    }
    if (veredicto || esCampoDeTexto(e.target) || !/^[1-6]$/.test(e.key)) return;
    const opcion = opcionesDe(leccion.tipo, item)[Number(e.key) - 1];
    if (opcion !== undefined) setRespuesta(opcion);
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const escuchar = (e: KeyboardEvent) => alTecla.current(e);
    window.addEventListener("keydown", escuchar);
    return () => window.removeEventListener("keydown", escuchar);
  }, []);

  const centrado = (contenido: ReactNode) => <View style={styles.centrado}>{contenido}</View>;

  if (fase === "cargando") return centrado(<ActivityIndicator size="large" color={colors.primary} />);

  if (fase === "error" || fase === "vacia" || !leccion) {
    return centrado(
      <>
        <Text style={styles.resultadoTexto}>
          {fase === "vacia" ? "Esta lección todavía no tiene ejercicios." : aviso}
        </Text>
        {fase === "error" ? (
          <Button label="Reintentar" Icono={ArrowPathIcon} onPress={() => void cargarTanda()} tamano="grande" />
        ) : null}
        <Button
          label="Volver a la sección"
          Icono={ArrowRightIcon}
          onPress={() => navigate(rutaDeLaSeccion)}
          variant="secondary"
          tamano="grande"
        />
      </>
    );
  }

  const puedeComprobar = item !== undefined && hayRespuesta(leccion.tipo, item, respuesta);
  const traduccion = leccion.tipo === "traduccion";

  return (
    <View style={styles.pantalla}>
      <View style={styles.cabecera}>
        <View style={styles.cabeceraContenido}>
          <Pressable onPress={salir} accessibilityRole="button" accessibilityLabel="Salir de la lección" hitSlop={8}>
            <XMarkIcon size={28} color={colors.textMuted} />
          </Pressable>
          <View style={styles.progreso}>
            <BarraProgreso valor={items.length - cola.length} maximo={items.length} etiqueta="Progreso de la tanda" />
          </View>
          {leccion.regla ? (
            <Pressable
              onPress={() => setVerRegla(true)}
              accessibilityRole="button"
              accessibilityLabel="Ver la regla rápida"
              hitSlop={8}
            >
              <LightBulbIcon size={26} color={colors.primaryOscuro} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {fase === "resultado" ? (
        <ScrollView contentContainerStyle={styles.cuerpo}>
          <ResultadoTanda
            aciertos={aciertosDeLaTanda}
            total={items.length}
            guardado={guardado}
            falloAlGuardar={falloAlGuardar}
            siguienteSeccion={guardado?.siguiente ? `${guardado.siguiente.nombre_corto} ${guardado.siguiente.titulo}` : null}
            onReintentarGuardar={() => guardar(aciertosDeLaTanda, items.length)}
            onOtraTanda={() => void cargarTanda()}
            onVolver={() => navigate(rutaDeLaSeccion)}
            onSiguiente={() => guardado?.siguiente && navigate(`/modulos/${modulo}/${guardado.siguiente.slug}`)}
          />
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.cuerpo} keyboardShouldPersistTaps="handled">
            <View style={styles.ejercicioMarco}>
              <Text style={styles.consigna}>{CONSIGNA[leccion.tipo]}</Text>
              <Ejercicio
                key={`${leccion.tipo}-${actual}-${paso}`}
                tipo={leccion.tipo}
                item={item}
                respuesta={respuesta}
                revisado={veredicto !== null}
                alCambiar={setRespuesta}
              />
            </View>
          </ScrollView>

          {veredicto ? (
            <HojaInferior
              acierto={veredicto.acierto}
              titulo={veredicto.titulo}
              texto={veredicto.texto}
              acciones={veredicto.voz ? <BotonVoz texto={veredicto.voz} /> : undefined}
              etiquetaBoton="Continuar"
              IconoBoton={ArrowRightIcon}
              onContinuar={continuar}
            />
          ) : (
            <View style={styles.pie}>
              <View style={[styles.pieContenido, !esCelular && styles.pieEscritorio]}>
                {traduccion ? (
                  <View style={esCelular ? styles.mitad : undefined}>
                    <Button
                      label="No lo sé"
                      Icono={EyeIcon}
                      onPress={() => comprobar(true)}
                      variant="secondary"
                      tamano="grande"
                      bloque
                    />
                  </View>
                ) : null}
                <View style={esCelular ? styles.mitad : styles.botonEscritorio}>
                  <Button
                    label="Comprobar"
                    Icono={CheckIcon}
                    onPress={() => comprobar()}
                    disabled={!puedeComprobar}
                    tamano="grande"
                    bloque
                  />
                </View>
              </View>
            </View>
          )}
        </>
      )}

      <Modal
        visible={confirmandoSalida}
        onClose={() => setConfirmandoSalida(false)}
        title="¿Salir de la lección?"
        footer={
          <>
            <Button
              label="Seguir"
              Icono={ArrowRightIcon}
              variant="secondary"
              tamano="grande"
              onPress={() => setConfirmandoSalida(false)}
            />
            <Button
              label="Salir"
              Icono={XMarkIcon}
              variant="danger"
              tamano="grande"
              onPress={() => navigate(rutaDeLaSeccion)}
            />
          </>
        }
      >
        <Text style={styles.cuerpoTexto}>Tu avance de esta tanda no se guardará.</Text>
      </Modal>

      <Modal visible={verRegla} onClose={() => setVerRegla(false)} title="Regla rápida">
        <Text style={styles.cuerpoTexto}>{leccion.regla}</Text>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, minHeight: "100dvh" as unknown as number, backgroundColor: colors.background },
  centrado: {
    flex: 1,
    minHeight: "100dvh" as unknown as number,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  cabecera: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    paddingTop: "max(16px, env(safe-area-inset-top))" as unknown as number,
  },
  cabeceraContenido: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  progreso: { flex: 1 },
  cuerpo: { flexGrow: 1, width: "100%", maxWidth: 640, alignSelf: "center", padding: spacing.xl },
  ejercicioMarco: { gap: spacing.xl },
  consigna: { fontSize: fontSizeGrande.titulo, fontWeight: "800", color: colors.text },
  cuerpoTexto: { fontSize: fontSizeGrande.boton, color: colors.text, lineHeight: 22 },
  pie: {
    borderTopWidth: 2,
    borderTopColor: colors.borderSoft,
    padding: spacing.xl,
    paddingBottom: "max(16px, env(safe-area-inset-bottom))" as unknown as number,
  },
  pieContenido: { width: "100%", maxWidth: 640, alignSelf: "center", flexDirection: "row", gap: spacing.lg },
  pieEscritorio: { justifyContent: "flex-end" },
  mitad: { flex: 1 },
  botonEscritorio: { minWidth: 200 },
  resultado: { gap: spacing.xl, paddingTop: spacing.xl },
  resultadoTitulo: {
    fontSize: fontSizeGrande.titulo + 4,
    fontWeight: "800",
    color: colors.exitoOscuro,
    textAlign: "center",
  },
  resultadoTexto: { fontSize: fontSizeGrande.boton + 2, fontWeight: "600", color: colors.text, textAlign: "center" },
  resultadoAcciones: { gap: spacing.lg, paddingTop: spacing.xl },
  error: { fontSize: fontSize.lg, color: colors.error, borderRadius: radios.md },
});
