import type { ReactNode } from 'react'
import { useAccounting } from '../context/AccountingContext'
import { IconArrowLeft, IconChevron } from './icons'

/** Rammen rundt hver side: tittel, året og sidens egne knapper øverst, og
 *  innholdet under i fast bredde.
 *
 *  Året sto før gjemt i innstillingene, selv om alt i appen avhenger av det.
 *  Nå står det i toppen av hver side der det betyr noe, og det er fortsatt én
 *  felles verdi: bytter du år her, bytter hele appen. */
export function Page({ title, showYear, actions, onBack, narrow, children }: {
  title: string
  /** Vis årsvelgeren. Av på sider der året ikke spiller noen rolle. */
  showYear?: boolean
  actions?: ReactNode
  onBack?: () => void
  /** Smalere innhold, for skjemaer og innstillinger som blir lange linjer
   *  ellers. */
  narrow?: boolean
  children: ReactNode
}) {
  const { error } = useAccounting()
  const width = narrow ? 'max-w-3xl' : 'max-w-5xl'

  return (
    <>
      <header className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur border-b border-slate-200/70">
        <div className={`${width} mx-auto px-4 lg:px-8 h-14 lg:h-16 flex items-center gap-2`}>
          {onBack && (
            <button onClick={onBack} title="Tilbake"
              className="text-slate-500 hover:text-slate-800 p-1 -ml-1 rounded-lg hover:bg-slate-100 transition">
              <IconArrowLeft />
            </button>
          )}
          <h1 className="text-lg lg:text-xl font-bold text-slate-800 truncate">{title}</h1>
          <div className="ml-auto flex items-center gap-2 shrink-0">
            {showYear && <YearSelect />}
            {actions}
          </div>
        </div>
      </header>

      <div className={`${width} mx-auto px-4 lg:px-8 pt-5 lg:pt-6 space-y-5`}>
        {/* En leseferil skal SES, på hver side. Uten dette viste appen 0 kr i
            inntekt og et flott overskudd da reglene slo til på inntektene. */}
        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
        )}
        {children}
      </div>
    </>
  )
}

/** Årsvelgeren. Vanlig nedtrekksliste under panseret, så telefonen viser sin
 *  egen velger. Teksten er 16 px på mobil: mindre enn det, og iPhone zoomer inn
 *  når du trykker på den. */
function YearSelect() {
  const { selectedYear, setSelectedYear, years } = useAccounting()
  return (
    <label className="relative">
      <span className="sr-only">Regnskapsår</span>
      <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}
        className="appearance-none bg-white border border-slate-200 rounded-lg pl-3 pr-8 py-1.5 text-base lg:text-sm font-semibold text-slate-800 shadow-sm hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer">
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">
        <IconChevron open={false} />
      </span>
    </label>
  )
}

/** Hvitt kort med tittel. Det samme kortet brukes på alle sidene, slik at
 *  appen ser ut som én ting. */
export function Card({ title, aside, id, bodyClass = 'p-5', children }: {
  title?: ReactNode
  aside?: ReactNode
  id?: string
  bodyClass?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="bg-white rounded-2xl border border-slate-200/70 shadow-sm scroll-mt-20">
      {title && (
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {aside}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

/** Knapp i sidehodet. `wide` skjuler den på mobil, der siden har sine egne
 *  knapper i innholdet og toppen ellers ville blitt for trang. */
export function HeaderButton({ onClick, primary, wide, children }: {
  onClick: () => void
  primary?: boolean
  wide?: boolean
  children: ReactNode
}) {
  const style = primary
    ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'
    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
  return (
    <button onClick={onClick}
      className={`${wide ? 'hidden md:flex' : 'flex'} items-center gap-1.5 border rounded-lg px-3 py-1.5 text-sm font-semibold shadow-sm transition ${style}`}>
      {children}
    </button>
  )
}
