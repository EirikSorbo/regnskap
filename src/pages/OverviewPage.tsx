import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { useSettings } from '../context/SettingsContext'
import { useAccounting } from '../context/AccountingContext'
import { useBackup } from '../context/BackupContext'
import { type DrivingEntry } from '../types'
import { yearEndChecks } from '../lib/year-end'
import { isOverdue, incomeDescription } from '../lib/invoice'
import { kr, fmtDate, antall } from '../lib/format'
import { Page, Card } from '../components/Page'
import { QuickAdd } from '../components/QuickAdd'
import { BackupReminder } from '../components/BackupReminder'
import { IconCheck } from '../components/icons'

/** Én rad i «Siste poster». Beløpet har fortegn: inntekt pluss, utgift minus. */
interface Post {
  key: string
  date: string
  title: string
  sub: string
  amount: number
  income: boolean
  to?: string
}

interface Attention {
  key: string
  text: string
  /** Rød for det som haster (forfalt), gul for resten. */
  urgent?: boolean
  to?: string
}

/** Oversikt: årets tall, det som krever handling, og de siste postene.
 *
 *  «Trenger oppmerksomhet» er de punktene i årsavslutningen du kan gjøre noe
 *  med nå, hentet fra samme regler (lib/year-end.ts). Før fant du dem bare
 *  hvis du åpnet sjekklista i desember. Inntekt uten faktura er holdt utenfor:
 *  den gjelder stort sett gamle år og er ikke noe du kan rette, bare vite om.
 *  Den står fortsatt i den fulle sjekklista på Rapporter. */
export default function OverviewPage() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const { busy, runFullBackup } = useBackup()
  const {
    loading, selectedYear: year, yearEntries, yearIncome, invoices, invoicesLoading,
    totalIncome, totalExpenses, amountOf,
  } = useAccounting()

  const result = totalIncome - totalExpenses
  const today = format(new Date(), 'yyyy-MM-dd')
  const sjekk = yearEndChecks({ year, entries: yearEntries, yearIncome, invoices, lastBackupAt: settings.lastBackupAt })
  const overdue = sjekk.outstanding.filter(i => isOverdue(i, today)).length

  const items: Attention[] = []
  if (sjekk.outstanding.length > 0) {
    items.push({
      key: 'utestående',
      urgent: overdue > 0,
      text: `${antall(sjekk.outstanding.length, 'faktura venter', 'fakturaer venter')} på betaling, til sammen ${kr(sjekk.outstandingSum)}`
        + (overdue > 0 ? `. ${overdue} er forfalt.` : ''),
      to: '/fakturaer?filter=utestående',
    })
  }
  if (sjekk.drafts.length > 0) {
    items.push({
      key: 'kladder',
      text: `${antall(sjekk.drafts.length, 'fakturakladd er', 'fakturakladder er')} ikke utstedt`,
      to: '/fakturaer?filter=kladd',
    })
  }
  if (sjekk.missingAttachment.length > 0) {
    items.push({
      key: 'vedlegg',
      text: `${antall(sjekk.missingAttachment.length, 'utgift mangler', 'utgifter mangler')} bilde av kvitteringen`,
      to: '/utgifter?vedlegg=mangler',
    })
  }
  if (sjekk.gaps.length > 0) {
    items.push({
      key: 'hull',
      text: `Hull i fakturanummerrekka: ${sjekk.gaps.join(', ')}`,
      to: '/rapporter#arsavslutning',
    })
  }

  const invoiceTitle = (id?: string) => {
    const inv = id ? invoices.find(x => x.id === id) : undefined
    return inv ? incomeDescription(inv) : undefined
  }

  // Siste poster: utgifter og inntekter i én liste, nyeste først. Inntektene er
  // de regnskapet fører (fakturaer på fakturadato og manuelle føringer), så en
  // utstedt faktura dukker opp her med en gang.
  const recent: Post[] = [
    ...yearEntries.map(e => {
      const d = e.entryType === 'driving' ? (e as DrivingEntry) : null
      return {
        key: `u-${e.id}`,
        date: e.date,
        title: d ? `${d.from} → ${d.to}` : (e.description || e.category.label),
        sub: e.category.label,
        amount: -amountOf(e),
        income: false,
        to: `/add?edit=${e.id}`,
      }
    }),
    ...yearIncome.map(i => ({
      key: `i-${i.id}`,
      date: i.date,
      // Tittelen bygges fra fakturaen når det finnes en, så raden sier hvilken
      // faktura og kunde det er selv om inntektsføringen mangler beskrivelse.
      title: invoiceTitle(i.invoiceId) ?? (i.description || 'Inntekt'),
      sub: 'Inntekt',
      amount: i.amount,
      income: true,
      // Inntekt fra en faktura åpner fakturaen. En håndført inntekt har ingen
      // side å åpne, og raden er da bare til å lese.
      to: i.invoiceId ? `/faktura/${i.invoiceId}` : undefined,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)

  return (
    <Page title="Oversikt" showYear>
      {/* Årets regnskap i tre tall. Inntekten er den regnskapet fører, altså
          fakturaer på fakturadato pluss inntekt ført manuelt: samme tall som
          resultatregnskapet og årsrapporten viser. */}
      <div className="bg-blue-600 text-white rounded-2xl p-5 lg:p-6">
        <p className="text-sm text-blue-100">Regnskap {year}</p>
        <dl className="mt-3 space-y-1.5 md:space-y-0 md:grid md:grid-cols-3 md:gap-6">
          <Stat label="Inntekter" value={kr(totalIncome)} />
          <Stat label="Utgifter" value={`−${kr(totalExpenses)}`} />
          <Stat label="Resultat" value={kr(result)} strong />
        </dl>
      </div>

      <BackupReminder lastBackupAt={settings.lastBackupAt} busy={busy} onBackup={() => runFullBackup()} />

      <QuickAdd />

      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <Card title="Trenger oppmerksomhet" bodyClass="">
          {loading || invoicesLoading ? (
            <p className="px-5 py-6 text-sm text-slate-400 text-center">Laster...</p>
          ) : items.length === 0 ? (
            <div className="px-5 py-5 flex items-center gap-2 text-sm text-slate-500">
              <IconCheck /> Ingenting å følge opp i {year}.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map(item => (
                <li key={item.key}>
                  <button onClick={() => item.to && navigate(item.to)}
                    className="w-full text-left px-5 py-3 flex items-start gap-3 hover:bg-slate-50 transition">
                    <span className={`shrink-0 mt-0.5 w-4 h-4 rounded-full text-white text-[10px] font-bold flex items-center justify-center ${item.urgent ? 'bg-red-500' : 'bg-amber-400'}`}>!</span>
                    <span className="flex-1 text-sm text-slate-700">{item.text}</span>
                    <span className="text-slate-300 shrink-0">→</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => navigate('/rapporter#arsavslutning')}
            className="w-full text-left px-5 py-3 border-t border-slate-100 text-xs text-blue-600 hover:bg-slate-50 rounded-b-2xl transition">
            Hele sjekklista for årsavslutningen
          </button>
        </Card>

        <Card title="Siste poster" bodyClass="">
          {loading || invoicesLoading ? (
            <p className="px-5 py-6 text-sm text-slate-400 text-center">Laster...</p>
          ) : recent.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-400 text-center">Ingen poster i {year} ennå.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map(post => {
                const body = (
                  <>
                    <div className="min-w-0">
                      <p className="text-sm text-slate-800 truncate">{post.title}</p>
                      <p className="text-xs text-slate-400">{fmtDate(post.date, 'd. MMM')} · {post.sub}</p>
                    </div>
                    <span className={`text-sm font-semibold tabular-nums shrink-0 ${
                      !post.income ? 'text-slate-800' : post.amount >= 0 ? 'text-green-600' : 'text-amber-600'
                    }`}>
                      {post.amount > 0 ? `+${kr(post.amount)}` : kr(post.amount)}
                    </span>
                  </>
                )
                const row = 'w-full text-left px-5 py-3 flex items-center justify-between gap-3'
                return (
                  <li key={post.key}>
                    {post.to ? (
                      <button onClick={() => navigate(post.to!)} className={`${row} hover:bg-slate-50 transition`}>{body}</button>
                    ) : (
                      <div className={row}>{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </Page>
  )
}


/** Ett av de tre tallene. På telefonen en rad med etiketten til venstre, på
 *  større skjermer en kolonne med tallet stort under etiketten. */
function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between md:block ${strong ? 'border-t border-white/20 pt-1.5 md:border-0 md:pt-0' : ''}`}>
      <dt className={`text-sm text-blue-100 ${strong ? 'font-semibold' : ''}`}>{label}</dt>
      <dd className={`tabular-nums ${strong ? 'text-xl md:text-3xl font-bold' : 'text-sm md:text-2xl font-semibold'} md:mt-1`}>{value}</dd>
    </div>
  )
}
