import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { useAccounting } from '../context/AccountingContext'
import { type Invoice, statusLabel, isOverdue, isOutstanding, outstandingTotal } from '../lib/invoice'
import { krExact, fmtDate } from '../lib/format'
import { Page, HeaderButton } from '../components/Page'
import { CustomerRegisterModal } from '../components/CustomerRegisterModal'
import { IconPlus } from '../components/icons'

const FILTERS = ['alle', 'kladd', 'utestående', 'betalt'] as const
type Filter = typeof FILTERS[number]

/** Fakturaene for året: tall øverst, filter, og lista. Kort på telefonen,
 *  tabell på større skjermer.
 *
 *  Filteret står i adressen (?filter=utestående), slik at Oversikt kan lenke
 *  rett til fakturaene som venter på betaling. */
export default function InvoiceListPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  // Både fakturaene og regnskapsåret kommer fra den felles tilstanden, så sidene
  // aldri kan vise hvert sitt år eller hvert sitt sett fakturaer.
  const { selectedYear: year, invoices, invoicesLoading: loading, invoicesError: error } = useAccounting()
  const asked = params.get('filter')
  const filter: Filter = FILTERS.find(f => f === asked) ?? 'alle'
  const [showCustomers, setShowCustomers] = useState(false)

  function setFilter(f: Filter) {
    const next = new URLSearchParams(params)
    if (f === 'alle') next.delete('filter')
    else next.set('filter', f)
    setParams(next, { replace: true })
  }
  const today = format(new Date(), 'yyyy-MM-dd')

  const yearInvoices = invoices.filter(i => i.issueDate.startsWith(String(year)))

  const shown = yearInvoices.filter(i => {
    if (filter === 'kladd') return i.status === 'kladd'
    // Samme regel som tallet over og Oversikt: en kreditnota venter ikke på
    // betaling, selv om den er utstedt.
    if (filter === 'utestående') return isOutstanding(i)
    if (filter === 'betalt') return i.status === 'betalt'
    return true
  })

  // Fakturert = utstedte fakturaer og kreditnotaer, altså det som faktisk er
  // ført som inntekt. Kladder teller ikke, de er ikke bilag ennå. Importerte
  // fakturaer teller med: de er inntekten for de årene, og er det eneste
  // regnskapet appen har derfra.
  const invoiced = yearInvoices
    .filter(i => i.status !== 'kladd')
    .reduce((s, i) => s + (i.kind === 'kreditnota' ? -i.total : i.total), 0)
  const outstanding = outstandingTotal(yearInvoices)
  const overdueCount = yearInvoices.filter(i => isOverdue(i, today)).length

  return (
    <Page title="Fakturaer" showYear actions={<>
      <HeaderButton wide onClick={() => setShowCustomers(true)}>Kunderegister</HeaderButton>
      <HeaderButton primary onClick={() => navigate('/faktura/ny')}><IconPlus /> <span className="hidden sm:inline">Ny faktura</span><span className="sm:hidden">Ny</span></HeaderButton>
    </>}>
      <div className="grid grid-cols-3 gap-2">
        <Kpi label="Fakturert" value={krExact(invoiced)} />
        <Kpi label="Utestående" value={krExact(outstanding)} tone={outstanding > 0 ? 'text-amber-600' : undefined} />
        <Kpi label="Forfalt" value={String(overdueCount)} tone={overdueCount > 0 ? 'text-red-600' : undefined} />
      </div>

      {/* På telefonen er toppen for trang til kunderegisteret, så det står
          her i stedet. */}
      <button onClick={() => setShowCustomers(true)}
        className="md:hidden w-full bg-white border border-slate-200 rounded-xl py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition">
        Kunderegister
      </button>

      <div className="flex gap-2 md:max-w-md">
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={`flex-1 basis-0 min-w-0 px-2 py-1.5 rounded-lg text-xs font-medium border transition capitalize ${filter === f ? 'bg-slate-800 text-white border-slate-800' : 'border-slate-300 text-slate-600 hover:bg-white'}`}>
            {f}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
      )}

      {loading ? (
        <div className="text-center text-slate-400 py-12">Laster...</div>
      ) : shown.length === 0 ? (
        <div className="text-center py-16 text-slate-400 space-y-1">
          <p className="text-sm">
            {yearInvoices.length === 0 ? `Ingen fakturaer i ${year}.` : 'Ingen fakturaer i dette filteret.'}
          </p>
          {/* Uten denne linja ser en tom liste helt lik ut enten du mangler
              fakturaer eller bare har valgt feil år. */}
          {yearInvoices.length === 0 && invoices.length > 0 && (
            <p className="text-xs">
              Du har {invoices.length} fakturaer i andre år. Bytt år øverst på siden.
            </p>
          )}
          {invoices.length === 0 && !error && (
            <p className="text-xs">Lag en ny faktura for å komme i gang.</p>
          )}
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-2">
            {shown.map(inv => <InvoiceRow key={inv.id} inv={inv} today={today} onClick={() => navigate(`/faktura/${inv.id}`)} />)}
          </div>
          <InvoiceTable invoices={shown} today={today} onOpen={inv => navigate(`/faktura/${inv.id}`)} />
        </>
      )}

      {showCustomers && <CustomerRegisterModal onClose={() => setShowCustomers(false)} />}
    </Page>
  )
}

/** Fargen på statusmerket, delt av kortene og tabellen. */
function statusTone(label: string): string {
  return label === 'Forfalt' ? 'bg-red-50 text-red-700 border-red-200'
    : label === 'Betalt' ? 'bg-green-50 text-green-700 border-green-200'
    : label === 'Kladd' ? 'bg-slate-100 text-slate-500 border-slate-200'
    : label === 'Kreditnota' || label === 'Kreditert' ? 'bg-amber-50 text-amber-700 border-amber-200'
    : 'bg-blue-50 text-blue-700 border-blue-200'
}

function signedTotal(inv: Invoice): string {
  return inv.kind === 'kreditnota' ? `−${krExact(inv.total)}` : krExact(inv.total)
}

/** Fakturaene som tabell, fra nettbrettbredde og opp. */
function InvoiceTable({ invoices, today, onOpen }: { invoices: Invoice[]; today: string; onOpen: (inv: Invoice) => void }) {
  return (
    <div className="hidden md:block bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden">
      <table className="w-full table-fixed text-sm">
        <thead className="bg-slate-50 border-b border-slate-100">
          <tr className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            <th className="text-left px-4 py-2.5 w-24">Nr</th>
            <th className="text-left py-2.5 pr-4">Kunde</th>
            <th className="text-left py-2.5 pr-4 w-28">Dato</th>
            <th className="text-left py-2.5 pr-4 w-28">Forfall</th>
            <th className="text-right py-2.5 pr-4 w-32">Beløp</th>
            <th className="text-left py-2.5 pr-4 w-28">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {invoices.map(inv => {
            const label = statusLabel(inv, today)
            return (
              <tr key={inv.id} onClick={() => onOpen(inv)} className="hover:bg-slate-50 cursor-pointer">
                <td className="px-4 py-2.5 tabular-nums text-slate-600 whitespace-nowrap">
                  {inv.number ? `${inv.kind === 'kreditnota' ? 'K ' : ''}${inv.number}` : <span className="text-slate-300">–</span>}
                </td>
                <td className="py-2.5 pr-4 text-slate-800 truncate">{inv.customer.name}</td>
                <td className="py-2.5 pr-4 text-slate-500 tabular-nums whitespace-nowrap">{fmtDate(inv.issueDate)}</td>
                <td className="py-2.5 pr-4 text-slate-500 tabular-nums whitespace-nowrap">
                  {inv.status === 'utstedt' && inv.kind === 'faktura' ? fmtDate(inv.dueDate) : <span className="text-slate-300">–</span>}
                </td>
                <td className="py-2.5 pr-4 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">{signedTotal(inv)}</td>
                <td className="py-2.5 pr-4">
                  <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${statusTone(label)}`}>{label}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function InvoiceRow({ inv, today, onClick }: { inv: Invoice; today: string; onClick: () => void }) {
  const label = statusLabel(inv, today)

  return (
    <button onClick={onClick} className="w-full text-left bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3 hover:bg-slate-50 transition">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-800 truncate">
            {inv.number ? `${inv.kind === 'kreditnota' ? 'Kreditnota' : 'Faktura'} ${inv.number}` : 'Kladd'} · {inv.customer.name}
          </p>
          <p className="text-xs text-slate-400">
            {fmtDate(inv.issueDate)}
            {inv.status === 'utstedt' && ` · forfaller ${fmtDate(inv.dueDate, 'd. MMM')}`}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-semibold text-slate-800">{signedTotal(inv)}</p>
          <span className={`inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${statusTone(label)}`}>{label}</span>
        </div>
      </div>
    </button>
  )
}

function Kpi({ label, value, tone = 'text-slate-800' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-white border border-slate-100 rounded-xl px-3 py-3 text-center shadow-sm">
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{label}</p>
      <p className={`text-sm font-bold mt-1 tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}
