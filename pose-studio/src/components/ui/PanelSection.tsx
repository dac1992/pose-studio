import type { ReactNode } from 'react'

type PanelSectionProps = {
  title: string
  hint?: string
  children: ReactNode
}

export function PanelSection({ title, hint, children }: PanelSectionProps) {
  return (
    <section className="border-b border-white/5 px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
          {title}
        </h2>
        {hint ? <span className="text-[10px] text-zinc-500">{hint}</span> : null}
      </div>
      {children}
    </section>
  )
}
