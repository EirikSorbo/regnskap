import { createContext, useContext, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'
import { useAccounting } from './AccountingContext'
import { SETTINGS_MANAGED_POSTS } from '../types'
import { downloadJsonBackup, downloadAttachmentZip, downloadFullBackup, downloadCsv } from '../lib/backup'

/** Nedlastingene: backup, vedlegg og regneark.
 *
 *  Het før PanelsContext og eide også skuffene og modalene i appen. De er nå
 *  sider, og det eneste som er igjen er nedlastingene. De ligger fortsatt over
 *  rutene av én grunn: en full backup tar tid. Startes den fra Oversikt og du
 *  går til Innstillinger mens den pågår, skal knappene der også vite at den
 *  kjører. */
interface BackupContextType {
  /** Sann mens en nedlasting pågår, slik at knappene som starter en kan låses. */
  busy: boolean
  backupJson: (year?: number) => void
  backupZip: (year?: number) => void
  runFullBackup: (year?: number) => void
  exportCsv: (year?: number) => void
}

const BackupContext = createContext<BackupContextType | null>(null)

export function BackupProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { settings, updateSettings } = useSettings()
  const acc = useAccounting()
  const [busy, setBusy] = useState(false)

  /** Kjører en nedlasting med opptatt-flagg og én felles feilmelding, slik at en
   *  feilet backup aldri etterlater knappene låst. */
  async function run(fn: () => Promise<void>) {
    if (!user || busy) return
    setBusy(true)
    try { await fn() }
    catch (err) { alert('Feil: ' + (err instanceof Error ? err.message : String(err))) }
    finally { setBusy(false) }
  }

  const backupJson = (year?: number) =>
    run(() => downloadJsonBackup(user!.uid, settings, acc.categories, year))

  const backupZip = (year?: number) => run(async () => {
    const res = await downloadAttachmentZip(user!.uid, acc.categories, year)
    if (!res) { alert('Ingen vedlegg funnet.'); return }
    if (res.added === 0) alert(`Ingen filer lastet ned.\n\nFeil:\n${res.errors.join('\n')}`)
    else if (res.errors.length) alert(`${res.added} lastet ned. ${res.errors.length} feilet:\n${res.errors.join('\n')}`)
  })

  const runFullBackup = (year?: number) => run(async () => {
    const res = await downloadFullBackup(user!.uid, settings, acc.categories, year)
    if (res.errors.length) alert(`${res.added} vedlegg lastet ned. ${res.errors.length} feilet:\n${res.errors.join('\n')}`)
    await updateSettings({ lastBackupAt: Date.now() })
  })

  function exportCsv(year?: number) {
    const list = acc.entries
      .filter(e => (!year || e.date.startsWith(String(year))) && !SETTINGS_MANAGED_POSTS.includes(e.category.post))
      .sort((a, b) => a.date.localeCompare(b.date))
    if (!list.length) { alert('Ingen utgiftsoppføringer å eksportere.'); return }
    downloadCsv(list, acc.amountOf, year)
  }

  return (
    <BackupContext.Provider value={{ busy, backupJson, backupZip, runFullBackup, exportCsv }}>
      {children}
    </BackupContext.Provider>
  )
}

export function useBackup() {
  const ctx = useContext(BackupContext)
  if (!ctx) throw new Error('useBackup må brukes innenfor BackupProvider')
  return ctx
}
