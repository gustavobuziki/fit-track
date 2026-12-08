# FitTrack

Registrador de treinos de academia, mobile-first, focado em velocidade de registro.
Next.js 15 (App Router) + TypeScript + Tailwind v4 + Supabase.

A especificação completa está em [FitTrack-prompt.md](FitTrack-prompt.md).

## Rodando localmente

Pré-requisitos: Node 20+, Docker (para o Supabase local).

```bash
npm install
npm run db:start          # sobe o Supabase local (Docker)
npm run db:reset          # aplica supabase/migrations 0001–0004 (27 exercícios no catálogo)
npm run db:types          # regenera src/types/database.ts a partir do banco
cp .env.example .env.local  # preencha com a URL e a publishable/anon key mostradas pelo db:start
npm run dev
```

Projeto Supabase hospedado: `npx supabase link --project-ref <ref>` e `npx supabase db push`.
Em *Authentication → Providers → Email*, desligue **Confirm email**.

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` | ESLint |
| `npm test` | Vitest (regras puras de `src/lib/domain`) |
| `npm run format` | Prettier |

> Windows: rode o Vitest a partir de `C:\...` (letra maiúscula). Com `c:\` o módulo é carregado
> duas vezes e os testes falham com `Cannot read properties of undefined (reading 'config')`.

## Estrutura

```
src/
  app/(auth)        Welcome, login, cadastro
  app/(tabs)        Início, Protocolos, Histórico, Perfil (com BottomNav)
  app/(full)        Editor de protocolo, sessão ativa, detalhes do histórico
  components/ui     Design system (BottomSheet, NumberField, Toast...)
  components/features  Componentes por domínio
  lib/domain        Regras puras + testes (volume, carga, datas, snapshot)
  lib/actions       Server actions (CRUD de protocolos, exercícios, sessões, perfil)
  lib/supabase      Clients browser/server/middleware
  middleware.ts     Renova sessão e protege rotas
supabase/migrations Schema, RLS, funções e catálogo
```

## Decisões de implementação

- **Sessão ativa** (`components/features/session`) fala direto com o Supabase pelo client do
  browser. Cada série confirmada vira um upsert numa fila persistida em
  `localStorage` (`fittrack:pending:<sessionId>`); a fila é reenviada no evento `online`, a cada
  10 s e ao reabrir a sessão. Finalizar só é liberado com a fila vazia.
- Sugestões da última vez aparecem como placeholder e só são gravadas ao confirmar (✓ ou ao sair
  de um card editado).
- Datas/horas são formatadas só no cliente (`LocalDate`), no fuso do dispositivo.
- Ícones PWA são gerados no build (`app/icons/[size]/route.tsx`, `app/apple-icon.tsx`).
