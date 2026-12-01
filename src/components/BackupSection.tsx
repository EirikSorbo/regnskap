import { useState } from 'react'
import { useAccounting } from '../context/AccountingContext'
import { useBackup } from '../context/BackupContext'
import { fmtDate } from '../lib/format'
import { IconOverview, IconUpload } from './icons'

/** Valg av år og hva som skal lastes ned. Selve nedlastingen skjer i
 *  BackupContext og lib/backup.
 *
 *  Var før en modal som ble åpnet fra rapporteringsskuffen eller fra
 *  årsavslutningen oppå den igjen. Nå står den rett på Innstillinger. */
export function BackupSection({ lastBackupAt }: { lastBackupAt?: number }) {
  const { years } = useAccounting()
  const { busy, backupJson, backupZip, runFullBackup, exportCsv } = useBackup()
  const [backupYear, setBackupYear] = useState<number | 'alle'>('alle')
  const y = backupYear === 'alle' ? undefined : backupYear
  const suffix = backupYear !== 'alle' ? ` for ${backupYear}` : ''

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-500">
        {lastBackupAt
          ? `Siste fulle backup: ${fmtDate(new Date(lastBackupAt).toISOString().slice(0, 10))}`
          : 'Du har ikke tatt en full backup ennå.'}
      </p>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">År</p>
        <div className="flex flex-wrap gap-2">
          <YearChip label="Alle år" active={backupYear === 'alle'} onClick={() => setBackupYear('alle')} />
          {years.map(yr => (
            <YearChip key={yr} label={String(yr)} active={backupYear === yr} onClick={() => setBackupYear(yr)} />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <button onClick={() => runFullBackup(y)} disabled={busy}
          className="w-full flex items-center gap-3 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl px-4 py-3 transition text-left">
          <IconOverview />
          <div>
            <p className="text-sm font-medium">{busy ? 'Laster ned...' : 'Full backup (JSON + ZIP)'}</p>
            <p className="text-xs text-white/60">Data og filer{suffix}</p>
          </div>
        </button>

        <div className="grid gap-2 sm:grid-cols-3">
          <Choice icon={<IconUpload />} title="Data (JSON)"
            sub={`Oppføringer og inntekter${backupYear !== 'alle' ? suffix : ' + innstillinger'}`}
            onClick={() => backupJson(y)} />
          <Choice icon={<IconOverview />} title="Filer (ZIP)"
            sub={`Kvitteringsvedlegg${suffix}`} disabled={busy} onClick={() => backupZip(y)} />
          <Choice icon={<IconUpload />} title="Utgifter (CSV)"
            sub={`Regneark for regnskapsfører${suffix}`} onClick={() => exportCsv(y)} />
        </div>
      </div>
    </div>
  )
}

function YearChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-sm border transition ${active ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
      {label}
    </button>
  )
}

function Choice({ icon, title, sub, onClick, disabled }: {
  icon: React.ReactNode
  title: string
  sub: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="w-full flex items-center gap-3 border border-slate-200 rounded-xl px-4 py-3 hover:bg-slate-50 disabled:opacity-50 transition text-left">
      <span className="text-slate-500 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-700">{title}</p>
        <p className="text-xs text-slate-400">{sub}</p>
      </div>
    </button>
  )
}
