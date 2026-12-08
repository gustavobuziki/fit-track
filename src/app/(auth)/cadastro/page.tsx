import type { Metadata } from 'next'
import { AuthForm } from '@/components/features/auth/AuthForm'

export const metadata: Metadata = { title: 'Criar conta' }

export default function CadastroPage() {
  return <AuthForm mode="signup" />
}
