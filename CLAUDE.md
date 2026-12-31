# CLAUDE.md

Guía para Claude Code al trabajar en este repositorio.

## Proyecto

**Titivox Edu** como sitio estático en GitHub Pages (`github.titivox.com`). Es la
versión sin servidor de `titivox-edu` (FastAPI, PostgreSQL, Redis, Docker): la
misma app y el mismo contenido. **No hay backend**: nada de lo que se haga en
el navegador se puede escribir en el repositorio.

| Carpeta | Qué es |
|---|---|
| `semillas/<módulo>/NN-slug.json` | El contenido: una sección por archivo |
| `scripts/` | `compilar-contenido.mjs`, `motor.mjs`, `gramatica.mjs`, `usuario.mjs` |
| `apps/web` | La PWA (React Native Web + Vite) |
| `packages/api` | Lo que era la API: cuentas, sesión, práctica, avance y respaldo, en el navegador |
| `packages/core` | Sesión (`AuthContext`), validación del login y tipos de ejercicio |
| `packages/ui` | Componentes y tokens |
| `usuarios.json` | Cuentas cifradas; sólo se edita con `npm run usuario` |
| `pruebas/` | Vitest |

Comandos: `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`. Cada
push a `main` publica (`.github/workflows/publicar.yml`).

## Contenido

`compilar-contenido.mjs` corre antes de `dev` y `build`: valida cada semilla y
escribe `apps/web/public/datos/` (no se versiona) con los ejercicios ya
construidos. Los prompts y el `config` de las semillas no se publican. Una fila
de banco o un bloque inválido detiene la publicación.

Forma de un archivo: `{"modulo", "modulo_info": {grupo, titulo, orden},
"seccion": {slug, nombre_corto, titulo, descripcion, orden, config,
lecciones: [{slug, tipo, titulo, regla, cantidad, orden, config, banco}],
explicacion: [{tipo, titulo, contenido, orden}]}}`.

- Cuatro lecciones por sección: `hueco`, `bloques`, `error`, `traduccion`, con
  al menos 5 filas de banco cada una.
- **`config.validador` de la sección:** `to_be` (el código comprueba la
  gramática y calcula la respuesta; también es el valor por defecto) o
  `ninguno` (sólo la forma; el ejercicio lleva su respuesta escrita). Casi
  todas las secciones usan `ninguno`:
  - `hueco`: `{"frase": "___ is a monster.", "opciones": ["This", "That"],
    "correcta": "This", "pista": "aquí · uno"}` (2 a 6 opciones).
  - `error` con `"modo": "par"` en la lección: `{"pregunta", "correcta",
    "incorrecta", "motivo"}`.
  - `bloques` y `traduccion`: `{"es", "en"}` (2 a 10 palabras en los bloques).
- **Con `to_be`:** `error` admite además `"modo": "respuesta_corta"` (la
  pregunta sale del banco) e `"interferencia"` (la trampa es la traducción
  palabra por palabra). `"respuesta_corta_de": "<lección>"` cierra la tanda con
  "Responde X afirmativamente".
- **Bloques de explicación:** `texto` (`parrafos`), `lista` (`items`),
  `tarjeta` (`lineas`: etiqueta, texto), `ejemplos` (`items`: en, es; `nota`),
  `trampa` (`texto`, `pares`: es, mal, bien). En los textos `**así**` es negrita.
- Sin caracteres no latinos; español distinto del inglés.

## Práctica y avance (`packages/api`)

- Una tanda no repite lo visto (60 claves por lección) hasta agotar el banco.
- **Lección aprobada:** 0,8 o más de aciertos al primer intento. **Sección
  aprobada:** todas sus lecciones. Lo aprobado no se pierde.
- **Nada se bloquea:** se recomienda por dónde seguir.
- Se corrige en el navegador; es práctica sin nota.
- Todo se guarda en `localStorage` con el id de la cuenta en la clave
  (`edu:{id}:avance`), por `módulo/sección/lección`: **cambiar un slug publicado
  pierde ese avance**. Cambiar la forma de `Avance` obliga a seguir leyendo la
  anterior y los respaldos ya descargados.

## Cuentas

`packages/api/src/cifrado.ts` lo comparten la app y `scripts/usuario.mjs` (Node
lo importa directo: sólo sintaxis de TypeScript que se pueda borrar). Cambiar la
derivación invalida todas las cuentas. El repositorio es público: ningún dato
personal en claro, en ningún archivo.

## Convenciones

- Textos de la app y mensajes en español.
- **Ningún componente escribe un color con su código:** sale de `colors` en
  `packages/ui/src/tokens.ts`. Excepciones: `index.html` y el `manifest` en
  `vite.config.ts`.
- Primario `#3A83F7` para botones e íconos; texto azul sobre blanco en
  `primaryOscuro`.
- **Comentarios sólo como título** del archivo y docstring de funciones.
- Prioridad al celular: piezas táctiles de 48 px.
- La app tiene que funcionar en la raíz y bajo `/<repositorio>/`: las rutas a
  archivos publicados salen de `import.meta.env.BASE_URL`.
- Sin dependencias nuevas de servicios externos.
