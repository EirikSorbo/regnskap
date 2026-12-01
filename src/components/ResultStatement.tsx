import { type PostGroup } from '../types'
import { krInt } from '../lib/format'
import { Card } from './Page'

/** Resultatregnskapet for året, slik det ser ut i Altinn: inntekt, hver post,
 *  og driftsresultatet nederst.
 *
 *  Lå før i en modal to klikk inne i rapporteringsskuffen. Nå står det først på
 *  Rapporter-siden. Forskuddsskatten har fått sitt eget kort ved siden av: den
 *  er ikke en del av regnskapet, og står derfor ikke inni det. */
export function ResultStatement({ year, groups, totalIncome, totalExpenses, entryCount, tripCount, totalKm, incomeDerived }: {
  year: number
  groups: PostGroup[]
  totalIncome: number
  totalExpenses: number
  entryCount: number
  tripCount: number
  totalKm: number
  /** Sann når årets inntekt er utledet fra fakturaene framfor ført som egne
   *  rader. Da bør det stå, så tallet ikke ser ut som et bilag det ikke er. */
  incomeDerived?: boolean
}) {
  const result = totalIncome - totalExpenses
  const active = groups.filter(g => g.sum > 0)
  const topCost = active.length > 0 ? active.reduce((a, b) => a.sum > b.sum ? a : b) : null

  return (
    <Card title={`Resultatregnskap ${year}`} bodyClass="">
      <div className="grid grid-cols-3 border-b border-slate-100 divide-x divide-slate-100">
        <Kpi label="Inntekter" value={krInt(totalIncome)} />
        <Kpi label="Utgifter" value={krInt(totalExpenses)} />
        <Kpi label="Resultat" value={krInt(result)} tone={result >= 0 ? 'text-green-600' : 'text-red-600'} />
      </div>

      <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>{entryCount} oppføringer</span>
        <span>{tripCount} kjøreturer · {totalKm.toLocaleString('nb-NO')} km</span>
        {topCost && <span>Største post: {topCost.cat.label}</span>}
      </div>

      <div className="px-5 pt-4 pb-2">
        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Inntekter</p>
        <Line post="3000" label="Salgsinntekter" value={totalIncome} tone={totalIncome > 0 ? 'text-green-600 font-semibold' : 'text-slate-300'} />
        {incomeDerived && (
          <p className="text-[11px] text-slate-400 mt-1">
            Regnet ut fra fakturaene for {year}. Året har ingen egne inntektsføringer.
          </p>
        )}
      </div>

      <div className="mx-5 border-t border-slate-100" />

      <div className="px-5 pt-4 pb-2">
        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2">Driftskostnader</p>
        <div>
          {groups.map(g => (
            <div key={g.cat.post} className={g.sum === 0 ? 'opacity-30' : ''}>
              <Line post={g.cat.post} label={g.cat.label} value={g.sum}
                tone={g.sum > 0 ? 'font-semibold text-slate-700' : 'text-slate-300'} />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between py-2.5 mt-1 border-t border-slate-200">
          <span className="text-sm font-semibold text-slate-600">Sum driftskostnader</span>
          <span className="text-sm font-bold tabular-nums text-slate-800">{krInt(totalExpenses)} kr</span>
        </div>
      </div>

      <div className={`mx-4 mb-4 rounded-xl px-5 py-4 ${result >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Driftsresultat {year}</p>
            {totalIncome > 0 && (
              <p className="text-[11px] text-slate-400 mt-0.5">Margin: {(result / totalIncome * 100).toFixed(0)} %</p>
            )}
          </div>
          <span className={`text-2xl font-bold tabular-nums ${result >= 0 ? 'text-green-700' : 'text-red-700'}`}>
            {krInt(result)} kr
          </span>
        </div>
      </div>
    </Card>
  )
}

function Line({ post, label, value, tone }: { post: string; label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="text-xs font-mono text-slate-300">{post}</span>
        <span className="text-sm text-slate-700 truncate">{label}</span>
      </div>
      <span className={`text-sm tabular-nums shrink-0 ${tone}`}>{krInt(value)} kr</span>
    </div>
  )
}

function Kpi({ label, value, tone = 'text-slate-800' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="px-3 py-4 text-center">
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{label}</p>
      <p className={`text-base lg:text-lg font-bold mt-1 tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}
