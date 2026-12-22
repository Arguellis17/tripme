import { Capacitor } from '@capacitor/core'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

/**
 * Minimal auth layer built on Supabase magic links.
 *
 * In local mode (no env vars) everything here is a no-op and the app keeps
 * using localStorage, so the two of us can develop without a backend.
 */

export function isAuthEnabled() {
  return isSupabaseConfigured
}

export async function getSession() {
  if (!supabase) return null

  const { data, error } = await supabase.auth.getSession()
  if (error) return null

  return data.session
}

export function onAuthChange(callback) {
  if (!supabase) return () => {}

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })

  return () => data.subscription.unsubscribe()
}

/**
 * Sends a one-time access code (and link on web). No passwords, no signup form.
 * @param {string} email
 */
export async function sendMagicLink(email) {
  if (!supabase) throw new Error('Supabase no está configurado.')

  // The Capacitor WebView serves the app from https://localhost, so protocol alone
  // can't tell us apart from the web. Inside the APK there is nowhere to redirect
  // to: login happens with the code, so only send emailRedirectTo on the web.
  const isWebOrigin =
    typeof window !== 'undefined' &&
    /^https?:$/.test(window.location.protocol) &&
    !Capacitor.isNativePlatform()

  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      ...(isWebOrigin ? { emailRedirectTo: window.location.origin } : {}),
      shouldCreateUser: true,
    },
  })

  if (error) throw error
}

/**
 * Validates the one-time code from the email. This is the path that works
 * inside the APK, where magic links would open the system browser instead.
 * Supabase decides the code length (8 digits by default), so we accept 6–10.
 * @param {string} email
 * @param {string} token
 */
export async function verifyEmailCode(email, token) {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'email',
  })

  if (error) throw error
}

export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}
