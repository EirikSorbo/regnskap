import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAccounting } from '../context/AccountingContext'
import { type Entry, filterEntries } from '../types'
import { deleteEntry } from '../lib/entries'
import { receiptsMissingAttachment } from '../lib/year-end'
import { Page, HeaderButton } from '../components/Page'
import { QuickAdd } from '../components/QuickAdd'
import { YearAmounts } from '../components/YearAmounts'
import { EntryList } from '../components/EntryList'
import { EntryTable } from '../components/EntryTable'
import { IconPlus } from '../components/icons'

/** Utgifter: alt som trekkes fra i året.
 *
 *  Øverst de tre faste årsbeløpene, som før lå i innstillingene. Under dem
 *  kvitteringene og kjøreturene, som kort på telefonen og tabell på større
 *  skjermer.
 *
 *  «Uten vedlegg» står i adressen (?vedlegg=mangler), slik at Oversikt kan
 *  lenke rett til de utgiftene som mangler kvittering. */
export default function ExpensesPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { loading, selectedYear, yearEntries, amountOf } = useAccounting()

  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Samme regel som årsavslutningen bruker, så tallet her og på Oversikt
  // alltid er det samme.
  const missing = receiptsMissingAttachment(yearEntries)
  const onlyMissing = params.get('vedlegg') === 'mangler'

  function toggleMissing() {
    const next = new URLSearchParams(params)
    if (onlyMissing) next.delete('vedlegg')
    else next.set('vedlegg', 'mangler')
    setParams(next, { replace: true })
  }

  const shown = filterEntries(onlyMissing ? missing : yearEntries, search)
  const emptyText = search || onlyMissing ? 'Ingen oppføringer passer filteret.' : undefined

  async function handleDelete(entry: Entry) {
    if (!confirm('Slett denne oppføringen?')) return
    try { await deleteEntry(entry) } catch (e) { console.error(e) }
  }

  const edit = (e: Entry) => navigate(`/add?edit=${e.id}`)

  return (
    <Page title="Utgifter" showYear
      actions={<HeaderButton primary wide onClick={() => navigate('/add')}><IconPlus /> Ny utgift</HeaderButton>}>

      <QuickAdd />

      <YearAmounts />

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Kvitteringer og kjøring {selectedYear}</h2>
          {!loading && (
            <p className="text-xs text-slate-400">
              {shown.length === yearEntries.length
                ? `${yearEntries.length} oppføringer`
                : `${shown.length} av ${yearEntries.length}`}
            </p>
          )}
        </div>

        {loading ? (
          <div className="text-center text-slate-400 py-12">Laster...</div>
        ) : (
          <>
            {yearEntries.length > 0 && (
              <div className="flex gap-2">
                <input type="search" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Søk i beskrivelse, post, beløp, sted…"
                  className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={toggleMissing} aria-pressed={onlyMissing}
                  className={`shrink-0 border rounded-xl px-3 py-2.5 text-xs font-medium shadow-sm transition ${
                    onlyMissing
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                  Uten vedlegg{missing.length > 0 ? ` (${missing.length})` : ''}
                </button>
              </div>
            )}

            <div className="md:hidden">
              <EntryList entries={shown} expandedId={expandedId} setExpandedId={setExpandedId}
                onDelete={handleDelete} onEdit={edit} getAmount={amountOf} emptyText={emptyText} />
            </div>
            <div className="hidden md:block">
              <EntryTable entries={shown} onEdit={edit} onDelete={handleDelete}
                getAmount={amountOf} emptyText={emptyText} />
            </div>
          </>
        )}
      </section>
    </Page>
  )
}
