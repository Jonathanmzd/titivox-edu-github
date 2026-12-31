/**
 * Constantes visuales compartidas por todos los componentes.
 *
 * El primario es el azul `#3A83F7`. El blanco sobre él tiene un contraste de
 * 3,6:1: alcanza para botones, bordes e íconos, pero no para texto chico. Por
 * eso los enlaces y el texto en azul sobre blanco usan `primaryOscuro`
 * (5,4:1), que también es el color del botón presionado o con el mouse encima.
 *
 * Ninguna pantalla escribe un color con su código: todo sale de acá.
 */

export const colors = {
  border: "#D0D5DD",
  borderSoft: "#EAECF0",
  borderFocus: "#3A83F7",
  borderError: "#D32F2F",
  text: "#101828",
  textMuted: "#667085",
  error: "#D32F2F",
  errorSoft: "#FEF3F2",
  exito: "#12B76A",
  exitoOscuro: "#027A48",
  exitoSoft: "#ECFDF3",
  primary: "#3A83F7",
  primaryOscuro: "#1F64D6",
  primarySoft: "#EBF3FE",
  primaryText: "#FFFFFF",
  disabled: "#9CA3AF",
  background: "#FFFFFF",
  surfaceMuted: "#F9FAFB",
  sombra: "#101828",
  avisoFondo: "#FEF3C7",
  avisoBorde: "#F59E0B",
  avisoTexto: "#92400E",
  interruptorEncendido: "#101828",
  interruptorApagado: "#98A2B3",
  overlay: "rgba(16, 24, 40, 0.5)",
};

/**
 * Escala tipográfica. `md` (11) es el texto normal de toda la interfaz: el
 * resto de tamaños se mueven alrededor de él, así que cambiar la escala aquí
 * cambia la densidad de web y móvil a la vez.
 */
export const fontSize = {
  xs: 9,
  sm: 10,
  md: 11,
  lg: 13,
  xl: 15,
  xxl: 17,
};

/** Familias de letra. Los títulos de los modales van en Inter (se carga en
 * `apps/web/index.html`); si no está, la del sistema. */
export const fontFamily = {
  titulo: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
};

/** Tamaños de los iconos de heroicons, alineados con la escala de texto. */
export const iconSize = {
  sm: 14,
  md: 16,
  lg: 18,
};

export const spacing = {
  xs: 2,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
};

export const radius = 8;
 
/** Radios de las piezas grandes y táctiles (fichas, botones grandes, tarjetas). */
export const radios = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

/** Tamaños de letra de la práctica y de los títulos de pantalla. */
export const fontSizeGrande = {
  boton: 15,
  ejercicio: 20,
  titulo: 24,
};

/** Alto del borde inferior que da el efecto de botón con relieve. */
export const relieve = 4;

/** Alto mínimo de todo lo que se toca con el dedo. */
export const altoTactil = 48;
