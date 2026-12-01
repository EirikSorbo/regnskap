import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar, BottomTabs } from './AppNav'

/** Skallet rundt alle sidene med meny: Oversikt, Utgifter, Fakturaer,
 *  Rapporter og Innstillinger, pluss fakturaskjemaet.
 *
 *  Utenfor ligger bevisst skjemaet for ny utgift (en flyt du går inn i og ut
 *  av, som på telefonen skal ha hele skjermen) og de to utskriftssidene, som
 *  viser et dokument som skal ut på papir. */
export function AppLayout() {
  const { pathname, hash } = useLocation()

  // Bytter du side, skal du starte øverst, ikke midt i lista du kom fra. Unntak:
  // en lenke til et bestemt sted på siden (#arsavslutning), som siden selv
  // blar til. Uten unntaket ville denne, som kjører etter sidens egen, blåst
  // den tilbake til toppen.
  useEffect(() => { if (!hash) window.scrollTo(0, 0) }, [pathname, hash])

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <div className="lg:pl-60 pb-28 lg:pb-12">
        {/* Egen ventetekst her, så menyen står stille mens en side lastes for
            første gang. Den ytre ventingen i App ville tømt hele skjermen. */}
        <Suspense fallback={<div className="py-24 text-center text-sm text-slate-400">Laster...</div>}>
          <Outlet />
        </Suspense>
      </div>
      <BottomTabs />
    </div>
  )
}
