import type { ReactNode } from 'react'
import { IconChevron, IconX } from './icons'

// Skallet rundt modalene, og den sammenleggbare seksjonen i innstillingene.
// Skuffene som også bodde her er borte: innholdet deres er blitt sider.

/** Modal: bunnark på mobil, sentrert kort på desktop. */
export function ModalShell({ title, onClose, footer, children }: {
  title: string
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      {/* Bunnarket holder av plass til hjemstreken på iPhone, slik at
          lagreknappen nederst ikke havner under den. */}
      <div className="relative w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100"><IconX /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0 border-t border-slate-100">{footer}</div>}
      </div>
    </div>
  )
}

/** Sammenleggbar seksjon på Innstillinger: tittel til venstre, en kort status
 *  til høyre, innholdet under når den er åpen. */
export function Section({ title, summary, open, onToggle, children }: {
  title: string
  summary?: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div>
      <button onClick={onToggle}
        className="w-full flex items-center justify-between text-sm font-semibold text-slate-700 mb-1">
        <span>{title}</span>
        <span className="flex items-center gap-1 text-slate-400 font-normal text-xs">
          {summary}
          <IconChevron open={open} />
        </span>
      </button>
      {open && children}
    </div>
  )
}
