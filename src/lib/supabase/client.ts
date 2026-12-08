import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database'

export function createClient() {
  // As variáveis NEXT_PUBLIC_* precisam ser lidas literalmente para o Next embuti-las no bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Supabase não configurado')
  return createBrowserClient<Database>(url, key)
}
