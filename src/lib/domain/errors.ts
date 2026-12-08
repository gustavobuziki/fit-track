const MESSAGES: Record<string, string> = {
  sessao_em_andamento: 'Você já tem um treino em andamento. Finalize-o antes de iniciar outro.',
  treino_nao_encontrado: 'Treino não encontrado.',
  treino_vazio: 'Este treino não tem exercícios. Adicione exercícios no editor do protocolo.',
  sessao_nao_encontrada: 'Sessão não encontrada ou já finalizada.',
  'Invalid login credentials': 'Email ou senha incorretos',
  'User already registered': 'Este email já está cadastrado',
  'Email not confirmed': 'Confirme seu email antes de entrar',
  'Password should be at least 6 characters': 'A senha deve ter pelo menos 6 caracteres',
}

/** Converte erros do Supabase/Postgres em mensagens amigáveis em português. */
export function friendlyError(
  error: unknown,
  fallback = 'Algo deu errado. Tente novamente.',
): string {
  const message =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : ''
  for (const [key, text] of Object.entries(MESSAGES)) {
    if (message.includes(key)) return text
  }
  if (/failed to fetch|network|fetch failed/i.test(message)) {
    return 'Sem conexão. Verifique sua internet e tente novamente.'
  }
  if (/rate limit/i.test(message)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  return fallback
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }
