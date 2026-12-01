import { useState, useRef, useEffect } from 'react'
import { collection, addDoc, doc, getDoc, getDocs, query, where, updateDoc, deleteField } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { NumberInput } from '../components/NumberInput'
import { CATEGORIES, DRIVING_CATEGORY, SETTINGS_MANAGED_POSTS, type ReceiptEntry, type DrivingEntry, getImageUrls, getImagePaths } from '../types'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { deleteStoragePaths } from '../lib/entries'
import { useGoBack } from '../hooks/useGoBack'
import { IconArrowLeft, IconCheck, IconPaperclip } from '../components/icons'

export default function AddReceiptPage() {
  const { user } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  // Skjemaet åpnes fra både Oversikt, Utgifter og årsavslutningen. Tilbake og
  // lagre skal sende deg dit du kom fra, ikke alltid til samme side.
  const goBack = useGoBack('/utgifter')
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const isEditing = !!editId

  const [categoryPost, setCategoryPost] = useState(() => {
    if (searchParams.get('type') === 'driving') return DRIVING_CATEGORY.post
    const postParam = searchParams.get('post')
    if (postParam && CATEGORIES.find(c => c.post === postParam)) return postParam
    return CATEGORIES[0].post
  })
  const isDriving = categoryPost === DRIVING_CATEGORY.post

  // Receipt fields
  const [amount, setAmount] = useState(0)
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([])
  const [existingImagePaths, setExistingImagePaths] = useState<string[]>([])
  // Stiene oppføringen hadde da den ble åpnet. Trengs for å kunne slette fra
  // Storage det du fjerner: uten dette forsvant stien fra dokumentet, mens
  // filen ble liggende igjen og fortsatt var nåbar via nedlastingslenken sin.
  const [originalImagePaths, setOriginalImagePaths] = useState<string[]>([])

  // Driving fields
  const [from, setFrom] = useState('Hjemme')
  const [to, setTo] = useState('')
  const [tripType, setTripType] = useState<'one-way' | 'return'>('return')
  const [distance, setDistance] = useState(0)
  const [passengers, setPassengers] = useState(0)

  // File attachments
  const [files, setFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Shared
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loadingEntry, setLoadingEntry] = useState(isEditing)

  // Load existing entry if editing
  useEffect(() => {
    if (!editId) return
    getDoc(doc(db, 'receipts', editId)).then(snap => {
      if (!snap.exists()) { navigate('/utgifter', { replace: true }); return }
      const data = snap.data()
      setCategoryPost(data.category?.post ?? CATEGORIES[0].post)
      setDate(data.date)
      setDescription(data.description || '')
      if (data.entryType === 'driving') {
        const d = data as DrivingEntry
        setFrom(d.from)
        setTo(d.to)
        setTripType(d.tripType)
        setDistance(Number(d.distance) || 0)
        setPassengers(Number(d.passengers) || 0)
      } else {
        const r = data as ReceiptEntry
        setAmount(Number(r.amount) || 0)
        setExistingImageUrls(getImageUrls(r))
        setExistingImagePaths(getImagePaths(r))
        setOriginalImagePaths(getImagePaths(r))
      }
      setLoadingEntry(false)
    }).catch(err => {
      // Uten dette ble redigeringssiden stående på «Laster...» for alltid ved feil.
      setError('Kunne ikke laste oppføringen: ' + (err instanceof Error ? err.message : String(err)))
      setLoadingEntry(false)
    })
  }, [editId, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setError('')
    setSaving(true)

    try {
      const cats = settings.categories ?? CATEGORIES
      const category = cats.find(c => c.post === categoryPost) ?? { post: categoryPost, label: categoryPost }

      if (isDriving) {
        if (!from || !to || !distance) { setError('Fyll inn fra, til og avstand.'); setSaving(false); return }
        const data = {
          entryType: 'driving' as const,
          date, category, description,
          from, to, tripType,
          distance,
          passengers: Math.trunc(passengers),
        }
        if (isEditing) {
          // Ikke rør ratePerKm/ratePerPassengerKm ved redigering — den fryste
          // satsen fra da turen ble registrert skal bli stående (updateDoc lar
          // felter som ikke sendes med være urørt).
          //
          // Kvitteringsfeltene fjernes derimot eksplisitt. Bytter du en
          // kvittering til kjøring, ble beløp og vedlegg ellers liggende igjen
          // på dokumentet: usynlige i appen, men de falt samtidig ut av
          // backup-ZIP-en, som bare ser på kvitteringer.
          await updateDoc(doc(db, 'receipts', editId!), {
            ...data,
            amount: deleteField(), imageUrl: deleteField(), imagePath: deleteField(),
            imageUrls: deleteField(), imagePaths: deleteField(),
          })
          await deleteStoragePaths(originalImagePaths)
        } else {
          await addDoc(collection(db, 'receipts'), {
            userId: user.uid, ...data, createdAt: Date.now(),
            ratePerKm: settings.drivingRatePerKm,
            ratePerPassengerKm: settings.drivingRatePerPassengerKm,
          })
        }
      } else {
        if (!Number.isFinite(amount) || amount < 0) { setError('Ugyldig beløp.'); setSaving(false); return }
        // Duplikatvarsel (kun ny oppføring): finnes samme beløp på samme dato alt?
        // Sjekkes FØR opplasting, så vi ikke laster opp bilder ved avbrudd. Egen
        // try/catch så en feilet sjekk aldri BLOKKERER lagring.
        if (!isEditing) {
          try {
            const amt = amount
            const dupSnap = await getDocs(query(collection(db, 'receipts'),
              where('userId', '==', user.uid), where('date', '==', date)))
            const dup = dupSnap.docs.some(d => {
              const r = d.data()
              return r.entryType === 'receipt' && Math.abs((Number(r.amount) || 0) - amt) < 0.005
            })
            if (dup && !confirm(`Det finnes allerede en utgift på ${amt.toLocaleString('nb-NO')} kr datert ${date}. Lagre likevel?`)) {
              setSaving(false); return
            }
          } catch { /* duplikatsjekk feilet — hopp over, ikke blokker lagring */ }
        }
        const imageUrls = [...existingImageUrls]
        const imagePaths = [...existingImagePaths]
        if (files.length > 0) {
          for (let i = 0; i < files.length; i++) {
            const f = files[i]
            const ext = f.name.split('.').pop()?.toLowerCase() || 'jpg'
            // Unik sti per opplasting. Tidligere ble stien avledet av post+dato+
            // løpenummer, så to ulike kvitteringer med samme post og dato skrev
            // begge til «…-001» og overskrev hverandres bilde stille i Storage.
            const unique = `${Date.now().toString(36)}${i}-${Math.random().toString(36).slice(2, 8)}`
            const path = `receipts/${user.uid}/${categoryPost}-${date}-${unique}.${ext}`
            const storageRef = ref(storage, path)
            // Innholdstypen MÅ settes. Uten den lagres filen som
            // «application/octet-stream», og da laster nettleseren den ned i
            // stedet for å vise den når du åpner lenken. «inline» sier at den
            // skal vises, ikke lastes ned.
            await uploadBytes(storageRef, f, {
              contentDisposition: 'inline',
              ...(f.type ? { contentType: f.type } : {}),
            })
            const url = await getDownloadURL(storageRef)
            imagePaths.push(path)
            imageUrls.push(url)
          }
        }
        const data = {
          entryType: 'receipt' as const,
          amount,
          date, category, description,
          imageUrl: imageUrls[0] || '',
          imagePath: imagePaths[0] || '',
          imageUrls,
          imagePaths,
        }
        if (isEditing) {
          await updateDoc(doc(db, 'receipts', editId!), {
            ...data,
            // Motsatt vei: kjørefeltene skal ikke bli stående på en kvittering.
            from: deleteField(), to: deleteField(), tripType: deleteField(),
            distance: deleteField(), passengers: deleteField(),
            ratePerKm: deleteField(), ratePerPassengerKm: deleteField(),
          })
          // Vedlegg du fjernet i skjemaet slettes nå også fra Storage.
          await deleteStoragePaths(originalImagePaths.filter(p => !imagePaths.includes(p)))
        } else {
          await addDoc(collection(db, 'receipts'), { userId: user.uid, ...data, createdAt: Date.now() })
        }
      }
      goBack()
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loadingEntry) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400 text-sm">Laster...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <header className="bg-white border-b border-slate-200 px-4 py-4 flex items-center gap-3">
        <button onClick={goBack} title="Tilbake" className="text-slate-500 hover:text-slate-800 p-1 rounded-lg hover:bg-slate-100 transition">
          <IconArrowLeft />
        </button>
        <h1 className="text-lg font-semibold text-slate-800">
          {isEditing ? 'Rediger oppføring' : isDriving ? 'Legg til kjøring' : 'Legg til utgift'}
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 pt-6 space-y-5">

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Kategori</label>
          <select
            value={categoryPost}
            onChange={e => setCategoryPost(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {(settings.categories ?? CATEGORIES).filter(c => !SETTINGS_MANAGED_POSTS.includes(c.post) || SETTINGS_MANAGED_POSTS.includes(categoryPost)).map(c => (
              <option key={c.post} value={c.post}>Post {c.post} – {c.label}</option>
            ))}
          </select>
        </div>

        {isDriving ? (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Fra</label>
              <input type="text" value={from} onChange={e => setFrom(e.target.value)} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="F.eks. Oslo" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Til</label>
              <input type="text" value={to} onChange={e => setTo(e.target.value)} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="F.eks. Bergen" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Tur/retur</label>
              <div className="flex gap-3">
                <button type="button" onClick={() => setTripType('one-way')}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition
                    ${tripType === 'one-way' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'}`}>
                  Enveis
                </button>
                <button type="button" onClick={() => setTripType('return')}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition
                    ${tripType === 'return' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'}`}>
                  Tur/retur
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Avstand (km){tripType === 'return' ? ' — én vei' : ''}
              </label>
              <NumberInput value={distance} onChange={setDistance} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0" />
              {distance > 0 && (
                <p className="text-xs text-slate-400 mt-1">
                  Totalt: {tripType === 'return' ? distance * 2 : distance} km
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Antall passasjerer (valgfritt)</label>
              <NumberInput value={passengers} onChange={setPassengers}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0" />
            </div>
          </>
        ) : (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Beløp (kr)</label>
            <NumberInput value={amount} onChange={setAmount} required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0,00" />
            <div className="mt-3">
              <label className="block text-sm font-medium text-slate-700 mb-1">Vedlegg (bilde / PDF)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                multiple
                className="hidden"
                onChange={e => {
                  const selected = e.target.files ? Array.from(e.target.files) : []
                  if (selected.length > 0) setFiles(prev => [...prev, ...selected])
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
              />
              {/* Existing attachments */}
              {existingImageUrls.map((_url, i) => (
                <div key={`existing-${i}`} className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-1.5">
                  <IconPaperclip />
                  <span className="text-slate-600 text-sm flex-1 truncate">{existingImagePaths[i]?.split('/').pop() || 'Vedlegg'}</span>
                  <button type="button" onClick={() => {
                    setExistingImageUrls(prev => prev.filter((_, j) => j !== i))
                    setExistingImagePaths(prev => prev.filter((_, j) => j !== i))
                  }} className="text-xs text-slate-400 hover:text-red-500">Fjern</button>
                </div>
              ))}
              {/* New files */}
              {files.map((f, i) => (
                <div key={`new-${i}`} className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-1.5">
                  <IconCheck />
                  <span className="text-green-700 text-sm flex-1 truncate">{f.name}</span>
                  <button type="button" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                    className="text-xs text-slate-400 hover:text-red-500">Fjern</button>
                </div>
              ))}
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 rounded-lg py-3 text-sm text-slate-500 hover:border-blue-400 hover:text-blue-500 transition flex items-center justify-center gap-2">
                <IconPaperclip /> {existingImageUrls.length + files.length > 0 ? 'Legg til flere vedlegg' : 'Legg ved kvittering (valgfritt)'}
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Dato</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} required
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Beskrivelse {isDriving ? '' : '(valgfritt)'}</label>
          <input type="text" value={description} onChange={e => setDescription(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={isDriving ? 'F.eks. konsert i Bergen' : 'F.eks. mikrofon til studio'} />
        </div>

        {error && (
          <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded p-2">{error}</p>
        )}

        <button type="submit" disabled={saving}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-xl transition text-base">
          {saving ? 'Lagrer...' : isEditing ? 'Lagre endringer' : 'Lagre'}
        </button>
      </form>
    </div>
  )
}