import { useState } from 'react'
import { CheckCircle2, KeyRound, Loader2, Mail, Plane } from 'lucide-react'
import { sendMagicLink, verifyEmailCode } from '../services/authService'

/**
 * Login for the shared diary. Only shown when Supabase is configured and
 * there is no session yet.
 *
 * Two-step flow with an emailed one-time code (no passwords). The code works
 * inside the Android APK too, where a magic link would open the system browser
 * instead of the app.
 */
export default function AuthGate() {
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const cleanEmail = email.trim()
  const cleanCode = code.replace(/\D/g, '').slice(0, 10)

  const requestCode = async (event) => {
    event?.preventDefault()
    if (!cleanEmail || busy) return

    setBusy(true)
    setErrorMessage('')

    try {
      await sendMagicLink(cleanEmail)
      setCode('')
      setStep('code')
    } catch (error) {
      setErrorMessage(error?.message || 'No pudimos enviar el código. Probá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const verifyCode = async (event) => {
    event.preventDefault()
    if (cleanCode.length < 6 || busy) return

    setBusy(true)
    setErrorMessage('')

    try {
      // On success the auth listener in App swaps this screen for the diary.
      await verifyEmailCode(cleanEmail, cleanCode)
    } catch {
      setErrorMessage('El código no es válido o ya venció. Revisá el último correo o pedí otro.')
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md overflow-hidden rounded-card border border-sand/80 bg-paper shadow-lift">
        <div className="warm-ribbon h-1.5 w-full" aria-hidden="true" />

        <div className="px-6 py-8 sm:px-8 sm:py-10">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber text-paper shadow-soft">
            <Plane className="h-6 w-6" aria-hidden="true" />
          </span>

          <p className="label-caps mt-5 text-[10px] text-ink-soft">TripMe Airways</p>
          <h1 className="mt-1 text-2xl leading-tight font-bold text-cocoa-deep">
            El diario compartido de viajes
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Entrá con tu email: te mandamos un código de acceso, sin contraseñas. Todo lo que
            agregues se sincroniza con el diario de la familia.
          </p>

          {step === 'email' ? (
            <form onSubmit={requestCode} className="mt-6 space-y-3">
              <label className="block">
                <span className="label-caps text-[10px] text-ink-soft">Tu email</span>
                <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-sand bg-cream/60 px-3 py-2.5 focus-within:border-amber">
                  <Mail className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nombre@correo.com"
                    className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft/70"
                  />
                </div>
              </label>

              {errorMessage && (
                <p role="alert" className="text-xs leading-relaxed text-cocoa-deep">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !cleanEmail}
                className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber px-5 py-3 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Enviando código…
                  </>
                ) : (
                  'Enviar código de acceso'
                )}
              </button>

              <p className="text-center text-[11px] leading-relaxed text-ink-soft">
                Si no llega en un minuto, mirá en spam. Cada código vence a los pocos minutos.
              </p>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 rounded-2xl border border-sand bg-cream/70 p-4">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-deep"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-ink-soft">
                  Te enviamos un código a{' '}
                  <strong className="font-semibold text-ink">{cleanEmail}</strong>. Escribilo acá
                  abajo.
                </p>
              </div>

              <form onSubmit={verifyCode} className="space-y-3">
                <label className="block">
                  <span className="label-caps text-[10px] text-ink-soft">
                    Código de acceso
                  </span>
                  <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-sand bg-cream/60 px-3 py-2.5 focus-within:border-amber">
                    <KeyRound className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      autoFocus
                      maxLength={10}
                      value={cleanCode}
                      onChange={(event) => setCode(event.target.value)}
                      placeholder="00000000"
                      aria-label="Código de acceso"
                      className="w-full bg-transparent text-lg font-semibold tracking-[0.35em] text-ink outline-none placeholder:font-normal placeholder:tracking-[0.35em] placeholder:text-ink-soft/50"
                    />
                  </div>
                </label>

                {errorMessage && (
                  <p role="alert" className="text-xs leading-relaxed text-cocoa-deep">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy || cleanCode.length < 6}
                  className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-amber px-5 py-3 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Entrando…
                    </>
                  ) : (
                    'Entrar al diario'
                  )}
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
                <button
                  type="button"
                  onClick={requestCode}
                  disabled={busy}
                  className="cursor-pointer font-semibold text-cocoa underline decoration-sand decoration-2 underline-offset-4 hover:text-cocoa-deep disabled:opacity-60"
                >
                  Reenviar código
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email')
                    setCode('')
                    setErrorMessage('')
                  }}
                  disabled={busy}
                  className="cursor-pointer text-ink-soft underline decoration-sand decoration-2 underline-offset-4 hover:text-ink disabled:opacity-60"
                >
                  Usar otro email
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
