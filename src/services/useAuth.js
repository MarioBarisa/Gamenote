import { t } from '../i18n/index.js';
import { ref } from 'vue'
import { supabase } from '../supabase'
import { useUserStore } from '../stores/user'
import { useRouter } from 'vue-router'

const ERROR_MAP = {
  'Invalid login credentials': t('common.incorrectEmailAddressOrPassword'),
  'Email not confirmed': t('useAuth.theEmailAddressHasntBeen'),
  'User already registered': t('useAuth.anAccountWithThatEmail'),
  'Password should be at least 6 characters': t('common.yourPasswordMustHaveAt'),
  'Unable to validate email address: invalid format': t('useAuth.invalidEmailAddressFormat'),
  'Signup requires a valid password': t('useAuth.enterAValidPassword'),
}

function translateError(msg) {
  return ERROR_MAP[msg] || msg
}

const WEB_AUTH_ERRORS = {
  invalid_request: 'turnstile.invalidRequest',
  challenge_required: 'turnstile.required',
  challenge_expired: 'turnstile.expired',
  challenge_failed: 'turnstile.rejected',
  challenge_unavailable: 'turnstile.unavailable',
  auth_unavailable: 'turnstile.authUnavailable',
  auth_refused: 'turnstile.authRefused',
  rate_limited: 'turnstile.rateLimited',
  invalid_credentials: 'common.incorrectEmailAddressOrPassword',
  email_not_confirmed: 'useAuth.theEmailAddressHasntBeen',
  email_exists: 'useAuth.anAccountWithThatEmail',
  user_already_exists: 'useAuth.anAccountWithThatEmail',
  weak_password: 'turnstile.weakPassword',
  email_address_invalid: 'useAuth.invalidEmailAddressFormat',
}

export function useAuth() {
  const userStore = useUserStore()
  const router = useRouter()
  const loading = ref(false)
  const errorMessage = ref('')

  const successMessage = ref('')

  async function finishSignIn() {
    const redirect = router.currentRoute.value.query.redirect
    await router.push(typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/')
  }

  async function authenticate(action, fields, token) {
    if (loading.value) return false
    loading.value = true
    errorMessage.value = ''
    successMessage.value = ''
    const fallback = action === 'login' ? 'useAuth.signInFailedTryAgain' : 'useAuth.signUpFailedTryAgain'
    try {
      const response = await fetch('/.netlify/functions/web-auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...fields, token }),
        cache: 'no-store',
        redirect: 'error',
      })
      const result = await response.json()
      if (!response.ok) {
        errorMessage.value = t(Object.hasOwn(WEB_AUTH_ERRORS, result?.error) ? WEB_AUTH_ERRORS[result.error] : fallback)
        return false
      }
      if (action === 'signup' && result.session === null) {
        successMessage.value = t('useAuth.checkYourEmailAndConfirm')
        return true
      }

      const { access_token, refresh_token } = result.session || {}
      const { data, error } = access_token && refresh_token
        ? await supabase.auth.setSession({ access_token, refresh_token })
        : {}
      if (error || !data?.session) {
        errorMessage.value = t(fallback)
        return false
      }
      userStore.setSession(data.session)
      if (!userStore.pendingMfa) {
        const target = router.currentRoute.value.query.redirect
        if (action === 'login' || (typeof target === 'string' && /^\/api-games\/\d+$/.test(target))) await finishSignIn()
        else await router.push('/')
      }
      return true
    } catch {
      errorMessage.value = t(fallback)
      return false
    } finally {
      loading.value = false
    }
  }

  function signIn(email, password, token) {
    return authenticate('login', { email: email.trim(), password }, token)
  }

  function signUp(email, password, name, token) {
    return authenticate('signup', { email: email.trim(), password, name: name.trim() }, token)
  }

  async function resetPassword(email) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
      if (error) return { success: false, error: translateError(error.message) || t('useAuth.theLinkCouldntBeSent') }
      return { success: true, error: '' }
    } catch (error) {
      return { success: false, error: translateError(error.message) || t('useAuth.theLinkCouldntBeSent') }
    }
  }

  async function updatePassword(newPassword) {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) return { success: false, error: translateError(error.message) || t('useAuth.thePasswordCouldntBeChanged') }
      return { success: true, error: '' }
    } catch (error) {
      return { success: false, error: translateError(error.message) || t('useAuth.thePasswordCouldntBeChanged') }
    }
  }

  return { loading, errorMessage, successMessage, signIn, finishSignIn, signUp, resetPassword, updatePassword }
}
