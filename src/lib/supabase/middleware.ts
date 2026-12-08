import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'
import { supabaseEnv } from './env'

const PROTECTED_PREFIXES = ['/inicio', '/protocolos', '/historico', '/perfil', '/sessao']
const AUTH_ROUTES = ['/', '/login', '/cadastro']

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const { url, key } = supabaseEnv()

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        )
      },
    },
  })

  // Não colocar código entre createServerClient e getUser: getUser renova o token.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname
  const isProtected = PROTECTED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))

  const redirectTo = (pathname: string) => {
    const target = request.nextUrl.clone()
    target.pathname = pathname
    target.search = ''
    const redirect = NextResponse.redirect(target)
    // Preserva cookies de sessão renovados.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }

  if (!user && isProtected) return redirectTo('/login')
  if (user && AUTH_ROUTES.includes(path)) return redirectTo('/inicio')

  return response
}
