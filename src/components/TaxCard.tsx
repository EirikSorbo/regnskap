import { useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import { TAX_TERMS, taxPaidSummary } from '../types'
import { krInt } from '../lib/format'
import { Card } from './Page'
import { NumberInput } from './NumberInput'

const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

/** Forskuddsskatt: innbetalt per termin, og hvor stor andel av resultatet det
 *  utgjør.
 *
 *  Beløpene ble før ført inn i innstillingene og andelen vist i en modal et
 *  helt annet sted. Nå står de sammen, rett ved resultatregnskapet de måles mot.
 *  Forskuddsskatt er ikke en kostnad i foretaket, så tallene her rører ikke
 *  resultatet. */
export function TaxCard({ year, result }: { year: number; result: number }) {
  const { settings, loading } = useSettings()
  const saved = settings.forskuddsskatt?.[String(year)]

  return (
    <Card title={`Forskuddsskatt ${year}`}>
      {loading ? (
        <p className="text-sm text-slate-400 py-4 text-center">Laster...</p>
      ) : (
        // Nøkkelen nullstiller skjemaet når året byttes eller de lagrede
        // beløpene endres utenfra, i stedet for en effekt som kopierer verdiene
        // inn i skjemaet etter hver tegning.
        <TaxForm key={`${year}:${(saved ?? []).join(',')}`} year={year} saved={saved} result={result} />
      )}
    </Card>
  )
}

function TaxForm({ year, saved, result }: { year: number; saved?: number[]; result: number }) {
  const { settings, updateSettings } = useSettings()
  const [terms, setTerms] = useState<number[]>(() =>
    Array.from({ length: TAX_TERMS }, (_, i) => saved?.[i] || 0))
  const [saving, setSaving] = useState(false)

  const dirty = terms.some((t, i) => t !== (saved?.[i] || 0))
  // Andelen regnes av det som står i feltene, så du ser svaret mens du skriver.
  const { paid, rate } = taxPaidSummary(terms, result)

  async function save() {
    setSaving(true)
    try {
      await updateSettings({ forskuddsskatt: { ...settings.forskuddsskatt, [String(year)]: terms } })
    } catch (err) {
      alert('Kunne ikke lagre: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Andel av resultatet</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {krInt(paid)} kr innbetalt
            {rate === null && paid > 0 && '. Resultatet er ikke positivt, så andelen kan ikke regnes ut.'}
          </p>
        </div>
        <span className="text-2xl font-bold tabular-nums text-slate-700 shrink-0">
          {rate !== null ? `${(rate * 100).toFixed(1).replace('.', ',')} %` : '–'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {terms.map((t, i) => (
          <div key={i}>
            <label className="block text-xs text-slate-500 mb-0.5">{i + 1}. termin</label>
            <NumberInput value={t} placeholder="0"
              onChange={n => setTerms(ts => ts.map((v, j) => j === i ? n : v))}
              className={inp} />
          </div>
        ))}
      </div>

      <button onClick={save} disabled={saving || !dirty}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition">
        {saving ? 'Lagrer...' : dirty ? 'Lagre' : 'Lagret'}
      </button>

      <p className="text-[11px] text-slate-400">
        Forskuddsskatt er ikke en kostnad i foretaket og påvirker ikke resultatet. Andelen viser
        bare hvor mye av det du har tjent som allerede er betalt inn.
      </p>
    </div>
  )
}
