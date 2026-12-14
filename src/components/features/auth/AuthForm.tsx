'use client'

import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/Header'
import { TextField } from '@/components/ui/TextField'
import { friendlyError } from '@/lib/domain/errors'
import { createClient } from '@/lib/supabase/client'

const emailSchema = z.string().trim().min(1, 'Informe seu email').email('Email inválido')
const passwordSchema = z.string().min(6, 'A senha deve ter pelo menos 6 caracteres')

const loginSchema = z.object({ email: emailSchema, password: passwordSchema })
const signupSchema = loginSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, 'Informe seu nome')
    .max(80, 'O nome deve ter no máximo 80 caracteres'),
})

type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter()
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [info, setInfo] = useState<string | null>(null)
  const isSignup = mode === 'signup'

  const set = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }))
    setErrors((er) => ({ ...er, [field]: undefined, form: undefined }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setInfo(null)
    const parsed = (isSignup ? signupSchema : loginSchema).safeParse(values)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors
        next[key] ??= issue.message
      }
      setErrors(next)
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { email, password } = parsed.data
    const result = isSignup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { name: (parsed.data as z.infer<typeof signupSchema>).name } },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    if (result.error) {
      setLoading(false)
      setErrors({ form: friendlyError(result.error) })
      return
    }
    if (!result.data.session) {
      // Projeto com confirmação de email ligada.
      setLoading(false)
      setInfo('Conta criada! Confirme seu email para entrar.')
      return
    }
    router.replace('/inicio')
    router.refresh()
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-none">
      <h1 className="text-3xl font-extrabold tracking-tight">
        {isSignup ? 'Criar conta' : 'Bem-vindo de volta'}
      </h1>
      <p className="text-ink-400 mt-2">
        {isSignup ? 'Leva menos de um minuto.' : 'Entre para registrar seu treino.'}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-4">
        {isSignup && (
          <TextField
            label="Nome"
            icon={User}
            autoComplete="name"
            placeholder="Seu nome"
            value={values.name}
            onChange={set('name')}
            error={errors.name}
            maxLength={80}
          />
        )}
        <TextField
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="voce@email.com"
          inputMode="email"
          autoCapitalize="none"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          label="Senha"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          placeholder={isSignup ? 'Crie uma senha' : 'Sua senha'}
          value={values.password}
          onChange={set('password')}
          error={errors.password}
          hint={isSignup ? 'Mínimo de 6 caracteres' : undefined}
          trailing={
            <IconButton
              label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </IconButton>
          }
        />

        {errors.form && (
          <p
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            role="alert"
          >
            {errors.form}
          </p>
        )}
        {info && (
          <p
            className="border-primary-500/30 bg-primary-500/10 text-primary-200 rounded-xl border px-4 py-3 text-sm"
            role="status"
          >
            {info}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={loading} className="mt-2">
          {isSignup ? 'Criar conta' : 'Entrar'}
        </Button>
      </form>

      <p className="text-ink-400 mt-auto pt-8 pb-8 text-center text-sm lg:mt-0 lg:pb-0">
        {isSignup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
        <Link
          href={isSignup ? '/login' : '/cadastro'}
          className="text-primary-400 hover:text-primary-300 inline-flex min-h-11 items-center font-semibold"
        >
          {isSignup ? 'Entrar' : 'Criar conta'}
        </Link>
      </p>
    </div>
  )
}
