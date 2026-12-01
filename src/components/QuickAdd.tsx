import { useNavigate } from 'react-router-dom'

/** Snarveiene til ny utgift. Står både på Oversikt og Utgifter, fordi det å
 *  føre en utgift er det du oftest gjør på telefonen.
 *
 *  Fire på rad, så de er smale på mobil: teksten får bryte framfor å flyte
 *  utenfor knappen. «Annet» er blå fordi den er den generelle inngangen, de tre
 *  andre er forhåndsvalgte kategorier. */
export function QuickAdd() {
  const navigate = useNavigate()
  return (
    <div className="flex gap-2">
      <Shortcut label="Utstyr" onClick={() => navigate('/add?post=6500')} />
      <Shortcut label="Mat og drikke" onClick={() => navigate('/add?post=7140')} />
      <Shortcut label="Kjøring" onClick={() => navigate('/add?type=driving')} />
      <Shortcut label="Annet" primary onClick={() => navigate('/add')} />
    </div>
  )
}

function Shortcut({ label, onClick, primary }: { label: string; onClick: () => void; primary?: boolean }) {
  const style = primary
    ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
  return (
    <button onClick={onClick}
      className={`flex-1 basis-0 min-w-0 border rounded-xl px-2 py-2.5 text-xs lg:text-sm font-medium leading-tight shadow-sm transition ${style}`}>
      {label}
    </button>
  )
}
