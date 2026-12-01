import { useState, type ReactNode } from 'react'
import { useAccounting } from '../context/AccountingContext'
import { useSettings } from '../context/SettingsContext'
import { managedPostAmount } from '../types'
import { kr } from '../lib/format'
import { ModalShell } from './Modal'
import { EkomModal } from './EkomModal'
import { AssetEditor } from './AssetEditor'
import { NumberInput } from './NumberInput'

type Open = 'ekom' | 'hjemmekontor' | 'avskrivninger' | null

/** De tre utgiftene som føres som ett beløp i året, ikke som kvitteringer:
 *  EKOM, hjemmekontor og avskrivninger.
 *
 *  Lå før i innstillingene. Men de er regnskap, ikke oppsett: de endres hvert
 *  år og teller i resultatet på lik linje med kvitteringene. Derfor står de nå
 *  øverst på Utgifter. Beløpet på hvert kort er det samme som resultatet
 *  regner med (managedPostAmount), så kortet og rapporten kan ikke vise ulikt. */
export function YearAmounts() {
  const { selectedYear: year } = useAccounting()
  const { settings, updateSettings, loading } = useSettings()
  const [open, setOpen] = useState<Open>(null)

  const amount = (post: string) => managedPostAmount(post, settings, year) ?? 0
  const hasAssets = (settings.assets?.length ?? 0) > 0

  return (
    <section>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-sm font-semibold text-slate-700">Faste årsbeløp {year}</h2>
        <p className="text-xs text-slate-400">Føres én gang per år</p>
      </div>
      {/* Knappene er låst til innstillingene er lest. Skjemaene bak leser
          verdiene sine én gang, når de åpnes, og ville ellers vist null. */}
      <div className="grid grid-cols-3 gap-2">
        <AmountButton label="EKOM" post="7500" amount={amount('7500')} disabled={loading} onClick={() => setOpen('ekom')} />
        <AmountButton label="Hjemmekontor" post="7770" amount={amount('7770')} disabled={loading} onClick={() => setOpen('hjemmekontor')} />
        <AmountButton label="Avskrivninger" post="6000" amount={amount('6000')} disabled={loading} onClick={() => setOpen('avskrivninger')} />
      </div>

      {open === 'ekom' && <EkomModal year={year} onClose={() => setOpen(null)} />}

      {open === 'hjemmekontor' && (
        <YearAmountModal year={year} field="hjemmekontorAmounts" title="Hjemmekontor" post="7770"
          onClose={() => setOpen(null)} />
      )}

      {open === 'avskrivninger' && (
        <YearAmountModal year={year} field="avskrivningerAmounts" title="Avskrivninger" post="6000"
          onClose={() => setOpen(null)}
          note={hasAssets
            ? 'Driftsmiddel-registeret under styrer post 6000. Beløpet over brukes bare hvis registeret er tomt.'
            : undefined}>
          <AssetEditor assets={settings.assets ?? []} year={year}
            onSave={assets => updateSettings({ assets })} />
        </YearAmountModal>
      )}
    </section>
  )
}

function AmountButton({ label, post, amount, disabled, onClick }: {
  label: string
  post: string
  amount: number
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="text-left bg-white border border-slate-200/70 rounded-xl shadow-sm px-2.5 sm:px-3 py-2.5 hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-50 transition min-w-0">
      {/* Litt mindre tekst på telefonen: tre kort i bredden gir under 90 px
          hver, og «Hjemmekontor» ble ellers kuttet. */}
      <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">{label}</p>
      <p className={`text-sm font-semibold tabular-nums mt-0.5 truncate ${amount > 0 ? 'text-slate-800' : 'text-slate-300'}`}>
        {amount > 0 ? kr(amount) : 'Ikke satt'}
      </p>
      <p className="text-[10px] text-slate-400 mt-0.5">Post {post}</p>
    </button>
  )
}

/** Ett årsbeløp, med plass til mer under (avskrivningene har registeret sitt). */
function YearAmountModal({ year, field, title, post, note, onClose, children }: {
  year: number
  field: 'hjemmekontorAmounts' | 'avskrivningerAmounts'
  title: string
  post: string
  note?: string
  onClose: () => void
  children?: ReactNode
}) {
  const { settings, updateSettings } = useSettings()
  const ys = String(year)
  const [amount, setAmount] = useState(settings[field][ys] || 0)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      await updateSettings({ [field]: { ...settings[field], [ys]: amount } })
      onClose()
    } catch (err) {
      alert('Kunne ikke lagre: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`${title} ${year}`} onClose={onClose}>
      <div className="px-5 py-5 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Årsbeløp</label>
          <p className="text-xs text-slate-400 mb-2">Føres på post {post}</p>
          <div className="flex gap-2">
            <NumberInput value={amount} onChange={setAmount} placeholder="0"
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button onClick={save} disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold px-4 py-2 rounded-lg transition whitespace-nowrap">
              {saving ? 'Lagrer...' : 'Lagre'}
            </button>
          </div>
          {note && <p className="text-xs text-amber-600 mt-2">{note}</p>}
        </div>
        {children}
      </div>
    </ModalShell>
  )
}
