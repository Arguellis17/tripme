# TripMe

Diario compartido de viajes en familia: destinos pendientes, ruleta de aventuras,
pase de abordar de cumpleaños, sellos y recuerdos Polaroid. Corre como web
(React + Vite + Tailwind) y como APK Android (Capacitor), con los datos en Supabase.

## Estructura

- `src/` — app React (componentes, servicios, utilidades).
- `supabase/` — `schema.sql` (tablas, RLS, trigger, seed) y `README.md` con la puesta en marcha.
- `android/` — proyecto nativo de Capacitor.
- `assets/` — fuentes de icono y splash (las genera `scripts/generate-assets.mjs`).
- `releases/` — APKs firmados listos para compartir.

## Desarrollo web

```sh
npm install
npm run dev
```

Sin `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` la app usa `localStorage` (modo local).
Con esas variables en `.env.local` usa el diario compartido de Supabase; el detalle
de credenciales, SMTP y plantillas está en `supabase/README.md`.

## Deploy web (GitHub Pages)

- Repo: https://github.com/Arguellis17/tripme
- Sitio: https://arguellis17.github.io/tripme/

Cada push a `main` dispara `.github/workflows/deploy.yml`: instala dependencias,
buildea con las variables de Supabase (la publishable key es pública, va en el
bundle igual) y publica `dist/` en Pages. El build usa `base: './'`, así que
funciona igual bajo el subpath `/tripme/` y dentro del WebView de Capacitor.

En Supabase, Auth → URL Configuration tiene como Site URL
`https://arguellis17.github.io/tripme/` y en Redirect URLs figuran esa URL
(`.../tripme/**`) y `http://localhost:5180` para desarrollo.

## APK Android

Requisitos:

- JDK 17+ (probado con 21 y 26).
- Android SDK con `platforms;android-37` y `build-tools;37.0.0`.
- `android/local.properties` con `sdk.dir=...` apuntando al SDK (no se versiona).

```sh
npm run android:apk
```

El comando buildea la web, sincroniza Capacitor y compila el release. La salida queda en
`android/app/build/outputs/apk/release/app-release.apk`; copiala a
`releases/TripMe-vX.Y.Z.apk` para compartirla.

- **Firma**: `android/keystore/tripme-release.jks` + `android/keystore.properties`
  (ambos ignorados por git). Guardá un backup: si se pierde la clave, las
  actualizaciones no se pueden instalar encima de la app existente.
- **Icono y splash**: `npm run android:assets` regenera los recursos desde
  `assets/`. Para cambiar el diseño editá `scripts/generate-assets.mjs`.
- **Sin `server.url`**: el APK lleva el bundle web adentro. Los datos (viajes, fotos)
  viven en Supabase, así que cargar viajes nuevos no requiere recompilar; los
  cambios de UI sí.

## Instalar en el celular

1. Descargar el APK en el teléfono:
   `https://pascsermnwieoxfzauqa.supabase.co/storage/v1/object/public/trip-photos/releases/TripMe-v1.0.2.apk`
2. Permitir instalar apps de origen desconocido cuando Android lo pida.
3. Abrir TripMe, escribir el email y pegar el código de acceso de 8 dígitos que
   llega al correo.
