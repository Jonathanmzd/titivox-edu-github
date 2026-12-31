# Titivox Edu

PWA para aprender inglés (A1 Elementary, A2 Pre-intermediate, B1 Intermediate,
B1+ Upper intermediate, B2 Pre advanced y C1 Advanced), publicada como sitio
estático en GitHub Pages: **https://github.titivox.com**

No hay servidor ni base de datos:

| Qué | Dónde vive |
|---|---|
| Cursos y ejercicios | `semillas/<módulo>/NN-slug.json` |
| Cuentas | `usuarios.json`, cifrado |
| Sesión y avance de cada estudiante | El navegador de ese dispositivo |

## Usarlo en tu máquina

Hace falta Node 22.18 o más nuevo.

```bash
npm install
npm run dev          # http://localhost:5173
npm test
npm run typecheck
npm run build        # deja el sitio en apps/web/dist
npm run preview      # sirve ese build en http://localhost:4173
```

## Cuentas

No hay registro en la web: las creas tú y publicas el cambio.

```bash
npm run usuario -- agregar     # crea una cuenta (Enter genera la contraseña)
npm run usuario -- clave       # cambia la contraseña; el avance se conserva
npm run usuario -- quitar      # borra la cuenta
git commit -am "cuentas" && git push
```

`usuarios.json` es público, así que hay que tener presente esto:

- No lleva correos, nombres ni contraseñas a la vista: cada cuenta va cifrada
  con su contraseña (PBKDF2-SHA256, 600.000 vueltas, y AES-GCM).
- Cualquiera puede descargarlo y probar contraseñas sin límite de intentos.
  **Usa las contraseñas generadas**; una corta o común se puede adivinar.
- Quien ya conozca un correo puede comprobar si tiene cuenta (cada una guarda
  un resumen lento del correo para poder cambiarle la contraseña).
- El login separa el avance de cada persona; **no protege el contenido**, que
  está publicado.
- Quitar una cuenta no la borra del historial de git.

## Avance de los estudiantes

Se guarda en el navegador, separado por cuenta. No se sincroniza entre
dispositivos ni lo ve el administrador. En **Perfil** se puede descargar y
restaurar; restaurar suma, nunca quita lo aprobado.

El navegador puede borrarlo (por ejemplo, Safari tras 7 días sin abrir la web).
Conviene instalar la app en la pantalla de inicio y descargar el avance de vez
en cuando.

## Contenido

Una sección por archivo. Se edita el JSON y se hace push. Para agregar una, se
crea el archivo siguiendo la forma de las que hay
(`NN` es el orden; `nombre_corto` es `S` + ese número).

```bash
npm run contenido    # valida todo y genera apps/web/public/datos
npm test
```

Si un ejercicio o un bloque está mal escrito, el comando dice cuál y no se
publica nada. Las reglas de cada tipo están en [CLAUDE.md](CLAUDE.md).

No cambies el `slug` de una sección o lección ya publicada: el avance se guarda
con ese nombre.

## Publicar

El repositorio es `Jonathanmzd/titivox-edu-github`. Cada push a `main` lanza el
flujo **Publicar**, que prueba, compila y publica:

```bash
git add -A
git commit -m "Describe el cambio"
git push
```

El resultado se ve en la pestaña *Actions*. Si algo falla, el sitio publicado no
cambia.

La primera vez:

1. El repositorio tiene que ser **público** (con el plan gratuito, Pages lo
   exige).
2. En *Settings → Pages → Source*, elige **GitHub Actions**.
3. Si el flujo corrió antes, vuelve a lanzarlo (*Actions → Publicar → Run
   workflow*).

Antes de publicar:

- Los commits públicos muestran el correo de git. Para usar el privado de
  GitHub (*Settings → Emails*) y corregir los commits que ya hiciste:

  ```bash
  git config user.email "ID+usuario@users.noreply.github.com"
  git rebase -r --root --exec "git commit --amend --no-edit --reset-author"
  ```

- Las semillas se hicieron a partir de láminas de `test-english.com`. Revisa
  que puedas publicarlas.

## El dominio github.titivox.com

1. **Cloudflare, DNS:** un `CNAME` con nombre `github` y destino
   `jonathanmzd.github.io`, en modo **DNS only** (nube gris).
2. **GitHub:** *Settings → Pages → Custom domain* → `github.titivox.com`.
3. Vuelve a lanzar el flujo **Publicar**: el sitio se compila para la raíz del
   dominio en vez de `/titivox-edu-github/`.
4. Cuando GitHub emita el certificado, activa **Enforce HTTPS**. Sin HTTPS no se
   puede entrar, porque el navegador no permite descifrar la cuenta.

No hace falta un archivo `CNAME`: publicando con Actions manda lo que diga la
configuración de Pages. Conviene además verificar `titivox.com` en los ajustes
de tu cuenta de GitHub (*Settings → Pages → Add a domain*) para que nadie más
pueda usar el subdominio.

`edu.titivox.com` sigue siendo del proyecto con Docker, por el túnel de
Cloudflare.
