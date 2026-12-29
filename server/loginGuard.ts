/**
 * Protection des tentatives de connexion administrateur.
 * - Limite par IP (échecs glissants sur une fenêtre) et par compte (verrou temporaire).
 * - Délai progressif avant réponse après chaque échec.
 * - L'état est en mémoire, indexé par e-mail normalisé et par IP : changer de cookie/session ne contourne rien.
 */

export const LOGIN_GUARD_DEFAULTS = {
  ipWindowMs: 15 * 60 * 1000,
  ipMaxFailures: 20,
  accountWindowMs: 15 * 60 * 1000,
  accountMaxFailures: 5,
  lockoutMs: 15 * 60 * 1000,
  baseDelayMs: 300,
  maxDelayMs: 3000,
} as const

export type LoginGuardOptions = typeof LOGIN_GUARD_DEFAULTS & {
  now: () => number
  sleep: (ms: number) => Promise<void>
}

export type LoginCheck =
  | { allowed: true }
  | { allowed: false; reason: 'ip' | 'account'; retryAfterSeconds: number }

export type LoginFailure = { attempts: number; delayMs: number; locked: boolean }

type AccountState = { failures: number[]; lockedUntil: number }

const MAX_ENTRIES = 5000

export function createLoginGuard(overrides: Partial<LoginGuardOptions> = {}) {
  const options: LoginGuardOptions = {
    ...LOGIN_GUARD_DEFAULTS,
    now: Date.now,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    ...overrides,
  }
  const ipFailures = new Map<string, number[]>()
  const accounts = new Map<string, AccountState>()

  const recent = (times: number[], now: number, windowMs: number) => times.filter((time) => now - time < windowMs)

  /** Retourne l'état du compte, en purgeant les échecs hors fenêtre et le verrou expiré. */
  function accountEntry(email: string, now: number): AccountState | undefined {
    const entry = accounts.get(email)
    if (!entry) return undefined
    if (entry.lockedUntil !== 0 && entry.lockedUntil <= now) {
      accounts.delete(email)
      return undefined
    }
    entry.failures = recent(entry.failures, now, options.accountWindowMs)
    return entry
  }

  function purge(now: number) {
    for (const [email, entry] of accounts) {
      if (entry.lockedUntil !== 0 && entry.lockedUntil <= now) accounts.delete(email)
      else if (!entry.failures.some((time) => now - time < options.accountWindowMs) && entry.lockedUntil === 0) accounts.delete(email)
    }
    for (const [ip, times] of ipFailures) {
      if (!times.some((time) => now - time < options.ipWindowMs)) ipFailures.delete(ip)
    }
  }

  /** Indique si une tentative peut être évaluée (verrou de compte ou limite IP atteinte). */
  function check(email: string, ip: string): LoginCheck {
    const now = options.now()
    const entry = accountEntry(email, now)
    if (entry && entry.lockedUntil > now) {
      return { allowed: false, reason: 'account', retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)) }
    }
    const ipRecent = recent(ipFailures.get(ip) ?? [], now, options.ipWindowMs)
    if (ipRecent.length === 0) ipFailures.delete(ip)
    else ipFailures.set(ip, ipRecent)
    if (ipRecent.length >= options.ipMaxFailures) {
      return {
        allowed: false,
        reason: 'ip',
        retryAfterSeconds: Math.max(1, Math.ceil((ipRecent[0] + options.ipWindowMs - now) / 1000)),
      }
    }
    return { allowed: true }
  }

  /** Enregistre un échec, applique le délai progressif et verrouille temporairement le compte au seuil. */
  async function recordFailure(email: string, ip: string): Promise<LoginFailure> {
    const now = options.now()
    const ipRecent = recent(ipFailures.get(ip) ?? [], now, options.ipWindowMs)
    ipRecent.push(now)
    ipFailures.set(ip, ipRecent)

    const entry = accountEntry(email, now) ?? { failures: [], lockedUntil: 0 }
    entry.failures.push(now)
    const attempts = entry.failures.length
    const delayMs = Math.min(options.maxDelayMs, options.baseDelayMs * 2 ** Math.max(0, attempts - 1))
    const locked = attempts >= options.accountMaxFailures
    if (locked) entry.lockedUntil = now + options.lockoutMs
    accounts.set(email, entry)

    if (ipFailures.size > MAX_ENTRIES || accounts.size > MAX_ENTRIES) purge(now)
    await options.sleep(delayMs)
    return { attempts, delayMs, locked }
  }

  /** Réinitialise les compteurs du compte et de l'IP après une connexion réussie. */
  function recordSuccess(email: string, ip: string) {
    accounts.delete(email)
    ipFailures.delete(ip)
  }

  return { check, recordFailure, recordSuccess }
}

export type LoginGuard = ReturnType<typeof createLoginGuard>
