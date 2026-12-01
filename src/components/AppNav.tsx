import type { ComponentType } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { IconGear, IconHome, IconInvoice, IconReceipt, IconReport } from './icons'

/** Navigasjonen: sidemeny på desktop, fanelinje i bunnen på mobil.
 *
 *  Begge tegnes fra samme liste, så de kan aldri peke ulike steder. Menyen
 *  følger det du gjør (se tallene, føre utgifter, fakturere, rapportere), ikke
 *  hvor ting tilfeldigvis var plassert teknisk. Innstillinger står for seg selv
 *  nederst i sidemenyen: det er oppsett du gjør sjelden, ikke daglig arbeid. */
interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  /** Fakturaskjemaet ligger på /faktura/..., men hører til Fakturaer. */
  active: (path: string) => boolean
}

const MAIN: NavItem[] = [
  { to: '/', label: 'Oversikt', icon: IconHome, active: p => p === '/' },
  { to: '/utgifter', label: 'Utgifter', icon: IconReceipt, active: p => p.startsWith('/utgifter') },
  { to: '/fakturaer', label: 'Fakturaer', icon: IconInvoice, active: p => p.startsWith('/faktura') },
  { to: '/rapporter', label: 'Rapporter', icon: IconReport, active: p => p.startsWith('/rapporter') },
]

const SETTINGS: NavItem = {
  to: '/innstillinger', label: 'Innstillinger', icon: IconGear, active: p => p.startsWith('/innstillinger'),
}

export function Sidebar() {
  const { pathname } = useLocation()
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-60 flex-col bg-white border-r border-slate-200">
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-100">
        <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="" className="w-7 h-7 rounded-md" />
        <span className="text-sm font-bold text-slate-800">Sørbø Musikk</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {MAIN.map(item => <SideLink key={item.to} item={item} active={item.active(pathname)} />)}
      </nav>
      <div className="px-3 py-4 border-t border-slate-100">
        <SideLink item={SETTINGS} active={SETTINGS.active(pathname)} />
      </div>
    </aside>
  )
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <Link to={item.to} aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
        active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      }`}>
      <Icon className="w-5 h-5" />
      {item.label}
    </Link>
  )
}

/** Fanelinja ligger nederst fordi det er der tommelen er. Den holder av plass
 *  til hjemstreken på iPhone (safe-area), ellers havner fanene under den. */
export function BottomTabs() {
  const { pathname } = useLocation()
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="max-w-lg mx-auto grid grid-cols-5">
        {[...MAIN, SETTINGS].map(item => {
          const Icon = item.icon
          const active = item.active(pathname)
          return (
            <Link key={item.to} to={item.to} aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10px] font-medium transition ${
                active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}>
              <Icon className="w-6 h-6" />
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
