import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'
import { useAccounting } from '../context/AccountingContext'
import { useBackup } from '../context/BackupContext'
import { incomeIsDerived } from '../lib/income'
import { Page, Card } from '../components/Page'
import { ResultStatement } from '../components/ResultStatement'
import { TaxCard } from '../components/TaxCard'
import { YearChart } from '../components/YearChart'
import { YearEndChecklist } from '../components/YearEndChecklist'
import { ReceiptListModal } from '../components/ReceiptListModal'
import { IconPrint, IconPaperclip } from '../components/icons'

/** Rapporter: alt som oppsummerer året, på én side.
 *
 *  Lå før i en skuff med knapper som åpnet hver sin modal, og modaler som åpnet
 *  nye modaler oppå. Det viktigste i appen, resultatet, var to klikk unna. Nå
 *  står resultatregnskapet først, forskuddsskatten og dokumentene ved siden av,
 *  grafen under, og sjekklista for årsavslutningen nederst. */
export default function ReportsPage() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const { settings } = useSettings()
  const { busy, runFullBackup } = useBackup()
  const acc = useAccounting()
  const [showReceipts, setShowReceipts] = useState(false)

  const year = acc.selectedYear
  const result = acc.totalIncome - acc.totalExpenses

  // Oversikt lenker rett til sjekklista (#arsavslutning). Ruteren blar ikke
  // selv til et anker, så det gjøres her når siden er tegnet.
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <Page title="Rapporter" showYear>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="space-y-5 min-w-0">
          <ResultStatement
            year={year}
            groups={acc.groups}
            totalIncome={acc.totalIncome}
            totalExpenses={acc.totalExpenses}
            entryCount={acc.yearEntries.length}
            tripCount={acc.trips.length}
            totalKm={acc.totalKm}
            incomeDerived={incomeIsDerived(acc.yearIncome)}
          />
          <YearChart
            year={year}
            entries={acc.yearEntries}
            incomeEntries={acc.yearIncome}
            amountOf={acc.amountOf}
            managedExpenses={acc.managedExpenses}
          />
        </div>

        <div className="space-y-5">
          <TaxCard year={year} result={result} />

          <Card title="Dokumenter" bodyClass="divide-y divide-slate-100">
            <DocLink icon={<IconPrint />} title={`Årsrapport ${year}`} sub="Til utskrift, eller lagre som PDF"
              onClick={() => navigate(`/rapport?year=${year}`)} />
            <DocLink icon={<IconPaperclip />} title="Kvitteringsarkiv" sub={`${acc.attachmentCount} vedlegg, alle år`}
              onClick={() => setShowReceipts(true)} />
          </Card>
        </div>
      </div>

      <YearEndChecklist
        year={year}
        entries={acc.yearEntries}
        yearIncome={acc.yearIncome}
        lastBackupAt={settings.lastBackupAt}
        busy={busy}
        onOpenEntry={id => navigate(`/add?edit=${id}`)}
        onOpenInvoices={() => navigate('/fakturaer')}
        onOpenBackup={() => runFullBackup()}
      />

      {showReceipts && <ReceiptListModal entries={acc.entries} onClose={() => setShowReceipts(false)} />}
    </Page>
  )
}

function DocLink({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-slate-50 transition first:rounded-t-none last:rounded-b-2xl">
      <span className="text-slate-400 shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-700">{title}</p>
        <p className="text-xs text-slate-400">{sub}</p>
      </div>
      <span className="text-slate-300 shrink-0">→</span>
    </button>
  )
}
