import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { useAccounting } from '../context/AccountingContext'
import { CATEGORIES } from '../types'
import { VERSION } from '../version'
import { Page, Card } from '../components/Page'
import { Section } from '../components/Modal'
import { CategoryEditor } from '../components/CategoryEditor'
import { CompanySection } from '../components/CompanySection'
import { BackupSection } from '../components/BackupSection'
import { ImportSection } from '../components/ImportSection'
import { NumberInput } from '../components/NumberInput'

const inputClass = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

/** Innstillinger: det du setter opp én gang, pluss backup og import.
 *
 *  Var før en skuff som også inneholdt årsvalget og årets regnskapsdata (EKOM,
 *  hjemmekontor, avskrivninger, forskuddsskatt). Året står nå øverst på hver
 *  side, årsbeløpene under Utgifter og forskuddsskatten under Rapporter. Det
 *  som er igjen her endrer seg sjelden. */
export default function SettingsPage() {
  const { loading } = useSettings()
  return (
    <Page title="Innstillinger" narrow actions={<span className="text-xs text-slate-400">{VERSION}</span>}>
      {/* Skjemaene under leser verdiene sine én gang, når de tegnes. Tegnes de
          før Firestore har svart, viser de standardverdier, og «Lagre
          kategorier» ville da skrevet standardkontoplanen over din egen. */}
      {loading
        ? <p className="text-sm text-slate-400 py-12 text-center">Laster innstillinger...</p>
        : <SettingsContent />}
    </Page>
  )
}

function SettingsContent() {
  const { user } = useAuth()
  const { settings, updateSettings } = useSettings()
  const { usedPosts } = useAccounting()

  // Seksjonene er uavhengige: flere kan stå åpne samtidig.
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const toggle = (name: string) => setOpen(o => ({ ...o, [name]: !o[name] }))

  const [ratePerKm, setRatePerKm] = useState(settings.drivingRatePerKm)
  const [ratePerPassengerKm, setRatePerPassengerKm] = useState(settings.drivingRatePerPassengerKm)

  /** Satsene skrives rett til innstillingene når de endres. */
  function saveRate(field: 'drivingRatePerKm' | 'drivingRatePerPassengerKm', v: number) {
    if (field === 'drivingRatePerKm') setRatePerKm(v)
    else setRatePerPassengerKm(v)
    void updateSettings({ [field]: v })
  }

  return (
    <>
      <Card title="Oppsett" bodyClass="divide-y divide-slate-100">
        <div className="px-5 py-4">
          <Section title="Foretaksopplysninger" open={!!open.company} onToggle={() => toggle('company')}
            summary={<span>{settings.company?.name ? 'Utfylt' : 'Mangler'}</span>}>
            <CompanySection />
          </Section>
        </div>

        <div className="px-5 py-4">
          <Section title="Kjøresatser" open={!!open.driving} onToggle={() => toggle('driving')}
            summary={<span>{ratePerKm.toFixed(2)} kr/km</span>}>
            <div className="space-y-3 mt-2">
              <p className="text-xs text-slate-400">Kjøring registreres på post 7080</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Kr per km</label>
                  <NumberInput value={ratePerKm} placeholder="0"
                    onChange={n => saveRate('drivingRatePerKm', n)} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Kr per passasjer per km</label>
                  <NumberInput value={ratePerPassengerKm} placeholder="0"
                    onChange={n => saveRate('drivingRatePerPassengerKm', n)} className={inputClass} />
                </div>
              </div>
            </div>
          </Section>
        </div>

        <div className="px-5 py-4">
          <Section title="Kategorier" open={!!open.cats} onToggle={() => toggle('cats')}
            summary={<span>{(settings.categories ?? CATEGORIES).length}</span>}>
            <CategoryEditor
              categories={settings.categories ?? CATEGORIES}
              usedPosts={usedPosts}
              onSave={(cats) => updateSettings({ categories: cats })}
            />
          </Section>
        </div>
      </Card>

      <Card title="Backup og nedlasting">
        <BackupSection lastBackupAt={settings.lastBackupAt} />
      </Card>

      <Card title="Importer backup">
        <ImportSection />
      </Card>

      <Card title="Konto">
        <p className="text-xs text-slate-400 mb-3">
          Logget inn som: <span className="font-medium text-slate-600">{user?.email}</span>
        </p>
        <button onClick={() => signOut(auth)}
          className="w-full sm:w-auto sm:px-6 text-sm text-red-500 border border-red-200 rounded-lg py-2 hover:bg-red-50 transition">
          Logg ut
        </button>
      </Card>
    </>
  )
}
