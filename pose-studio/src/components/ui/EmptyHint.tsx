import type { ReactNode } from 'react'

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-white/10 px-3 py-4 text-center text-[11px] leading-relaxed text-zinc-400">
      {children}
    </p>
  )
}
