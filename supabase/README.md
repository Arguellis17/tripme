# Backend compartido (Supabase)

TripMe guarda el diario en Postgres y las fotos en Storage. Las dos cuentas
pertenecen al mismo diario, así que lo que una escribe la otra lo ve.

## Puesta en marcha (una sola vez)

1. **Creá el proyecto** en <https://supabase.com> (plan gratuito).
2. **Corré el esquema**: Dashboard → SQL Editor → New query → pegá
   `supabase/schema.sql` completo → Run.
3. **Configurá las URLs de auth**: Dashboard → Authentication → URL
   Configuration.
   - `Site URL`: `http://localhost:5180` (o el puerto donde corras Vite).
   - `Redirect URLs`: agregá esa misma URL.
   - Cuando tengas el dominio real, agregalo acá también.
4. **Configurá un SMTP propio** (Authentication → Emails → Set up SMTP).
   Supabase no deja editar las plantillas de email con su SMTP por defecto.
5. **Poné la plantilla del correo**: Dashboard → Authentication → Emails.
   Editá `Magic link or OTP` y `Confirm sign up` (las cuentas nuevas usan
   esta última la primera vez), pasá el cuerpo a modo `Source` y pegá el
   HTML de `supabase/email-templates/access-code.html`. El asunto es
   “Tu código para TripMe”. La plantilla usa `{{ .Token }}` (código de
   acceso, el camino que funciona dentro del APK) y `{{ .ConfirmationURL }}`
   (botón “Entrar a TripMe →” para la web). Está armada con tablas y CSS
   inline para que Gmail no la rompa. Supabase manda 8 dígitos por defecto;
   la app acepta de 6 a 10.
6. **Copiá las credenciales**: Dashboard → Project Settings → API Keys.
   - `Project URL` → `VITE_SUPABASE_URL`
   - `Publishable key` (`sb_publishable_…`) → `VITE_SUPABASE_ANON_KEY`
     (o la legacy `anon public` en “View legacy API keys”).

   Guardalas en `.env.local` (partí de `.env.example`).
7. **Reiniciá el dev server** y entrá con el email de cada una. El trigger
   `on_auth_user_created` las suma al diario automáticamente.
8. **Cerrá el registro público**: Authentication → Sign In / Providers →
   desactivá `Allow new users to sign up` y guardá. Las cuentas que ya existen
   siguen entrando normal con su código; solo se bloquean las altas nuevas.
   - Para sumar a alguien con el registro cerrado: Authentication → Users →
     `Add user` → `Create new user`. Poné el email, cualquier contraseña
     temporal (no se usa: el acceso es por código) y dejá tildado
     `Auto confirm user?`. El trigger lo suma al diario al instante.
   - Si preferís que la persona se registre sola, volvé a activar el registro
     un momento, que entre una vez con su email y desactivalo otra vez.

## Cómo se ve el modelo

```
diaries            (slug: 'nuestro-diario')
  └─ diary_members (user_id)  ← trigger al crear la cuenta
  └─ trips         (diary_id) ← RLS: solo miembros del diario
```

- **RLS**: `is_diary_member(diary_id)` decide lectura y escritura. El `anon key`
  puede viajar en el cliente sin riesgo: sin sesión válida no devuelve filas.
- **Fotos**: bucket público `trip-photos`, ruta `{tripId}/{timestamp}.jpg`. La
  URL es incomprensible sin el ID exacto; la escritura exige sesión.
- **Modo local**: si faltan las variables de entorno, `tripsService.js` sigue
  usando `localStorage`. Nada se rompe.
- **Tiempo real**: `subscribeToTrips()` escucha `postgres_changes` en
  `public.trips` (canal `trips-realtime`). Para que los eventos lleguen, la
  tabla tiene que estar en la publicación `supabase_realtime`; el
  `schema.sql` ya lo deja configurado. Si falta en un proyecto existente,
  corré esto en el SQL Editor:

  ```sql
  alter publication supabase_realtime add table public.trips;
  ```

  RLS filtra los INSERT y UPDATE para que cada usuario reciba solo los viajes
  de su diario. En `DELETE`, Postgres manda únicamente la primary key
  (`old.id`) y la app solo quita el viaje si coincide con uno de su estado.

## Login desde el APK

El enlace mágico abre el navegador del teléfono, no la app. Por eso el login
usa el código de acceso (`{{ .Token }}` en el template + `verifyOtp`):
funciona igual en el navegador y dentro del WebView de Capacitor, sin deep
links ni redirects.

En la web el correo también trae el botón del enlace, así que se puede entrar
de las dos formas.
