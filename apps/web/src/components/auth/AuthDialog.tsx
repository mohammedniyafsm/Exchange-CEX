import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { X } from 'lucide-react'
import { apiRequest, setAccessToken } from '../../services/http'
import { CryptoLatticeMark } from '../ui/CryptoLatticeLogo'

type AuthUser = { id: string; email: string }
type AuthResult = { success: boolean; token: string; user: AuthUser; message?: string }

type Props = {
  initialMode: 'signin' | 'signup'
  onClose: () => void
  onAuthenticated: (result: AuthResult) => void
}

export function AuthDialog({ initialMode, onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const result = await apiRequest<AuthResult>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })
      if (!result.token || !result.user) {
        throw new Error('The server returned an invalid authentication response')
      }
      setAccessToken(result.token)
      onAuthenticated(result)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        className="relative w-full max-w-[400px] rounded-2xl border border-white/[0.12] bg-[#111113] p-6 text-[#ededed] shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#85858b] transition-colors hover:bg-white/[0.06] hover:text-white active:scale-[0.95]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <CryptoLatticeMark className="h-7 w-7" theme="dark" />
          <span className="text-xs font-medium text-[#85858b]">CryptoLattice</span>
        </div>

        <h2
          id="auth-dialog-title"
          className="mt-5 text-xl font-semibold tracking-[-0.02em] text-white"
        >
          {mode === 'signin' ? 'Sign in to trade' : 'Create your account'}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#85858b]">
          {mode === 'signin'
            ? 'Access your spot balances, open orders, and live execution.'
            : 'Create an exchange account to start trading SOL/USDC.'}
        </p>

        <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#a1a1a6]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@domain.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.1] bg-[#0a0a0c] px-3 text-sm text-white outline-none transition-colors placeholder:text-[#52525b] focus:border-white/30"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#a1a1a6]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              minLength={mode === 'signup' ? 8 : undefined}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
              className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.1] bg-[#0a0a0c] px-3 text-sm text-white outline-none transition-colors placeholder:text-[#52525b] focus:border-white/30"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 px-3 py-2 text-xs text-[#f87171]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#fafafa] text-sm font-medium !text-[#09090b] transition-all active:scale-[0.98] hover:bg-white disabled:opacity-50"
          >
            {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="mt-5 border-t border-white/[0.08] pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin')
              setError('')
            }}
            className="text-xs text-[#85858b] transition-colors hover:text-white"
          >
            {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
          </button>
        </div>
      </motion.section>
    </div>
  )
}
