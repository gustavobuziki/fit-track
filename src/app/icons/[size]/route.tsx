import { renderAppIcon } from '@/lib/app-icon'

const SIZES: Record<string, { size: number; maskable: boolean }> = {
  '192.png': { size: 192, maskable: false },
  '512.png': { size: 512, maskable: false },
  'maskable-512.png': { size: 512, maskable: true },
}

export const dynamic = 'force-static'

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params
  const config = SIZES[size]
  if (!config) return new Response('Not found', { status: 404 })
  return renderAppIcon(config.size, { maskable: config.maskable })
}
