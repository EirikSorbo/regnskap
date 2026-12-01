import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { readBackupFile, runImport, describeParsedBackup, type ParsedBackup } from '../lib/backup'
import { IconUpload } from './icons'

/** Import av en tidligere backup. Lå før nederst i rapporteringsskuffen, og
 *  står nå på Innstillinger sammen med backupen den hører til.
 *
 *  Importen er en skjermflyt (les fil → vis hva som ble funnet → velg metode);
 *  selve skrivingen ligger i lib/backup. */
export function ImportSection() {
  const { user } = useAuth()
  const { settings, updateSettings } = useSettings()
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState<ParsedBackup | null>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    e.target.value = ''
    setStatus('Leser fil...')
    try {
      const parsed = await readBackupFile(file)
      setStatus(describeParsedBackup(parsed, user.uid))
      setPending(parsed)
    } catch (err) {
      setStatus('Feil: ' + (err instanceof Error ? err.message : String(err)))
      setPending(null)
    }
  }

  async function execute(mode: 'merge' | 'restore') {
    if (!user || !pending) return
    const parsed = pending
    setPending(null)
    try {
      setStatus(await runImport({
        uid: user.uid, parsed, mode,
        onStatus: setStatus,
        applySettings: updateSettings,
        currentNextInvoiceNumber: settings.nextInvoiceNumber ?? 1,
      }))
    } catch (err) {
      setStatus('Feil: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  return (
    <div>
      <p className="text-xs text-slate-500 mb-3">Les inn en tidligere backup-fil (JSON eller ZIP).</p>
      <label className="w-full sm:w-auto inline-flex items-center gap-2 text-sm text-slate-700 border border-slate-200 rounded-lg px-3 py-2.5 hover:bg-slate-50 transition cursor-pointer">
        <IconUpload />
        <span>Velg backup-fil</span>
        <input type="file" accept=".json,.zip,application/json,application/zip" className="hidden" onChange={handleFile} />
      </label>
      {status && (
        <p className={`text-xs mt-2 px-1 ${status.startsWith('✓') ? 'text-green-600' : status.startsWith('Feil') ? 'text-red-500' : 'text-slate-400'}`}>
          {status}
        </p>
      )}
      {pending && (
        <div className="flex gap-2 mt-3">
          <button onClick={() => execute('merge')}
            className="flex-1 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg px-3 py-2.5 hover:bg-slate-50 transition">
            Slå sammen
          </button>
          <button onClick={() => { if (confirm('Dette sletter ALL eksisterende data og erstatter med backup. Er du sikker?')) execute('restore') }}
            className="flex-1 text-sm font-medium text-red-600 border border-red-300 rounded-lg px-3 py-2.5 hover:bg-red-50 transition">
            Gjenopprett
          </button>
        </div>
      )}
    </div>
  )
}
