import { useLocation, useNavigate } from 'react-router-dom'

/** Tilbake dit du kom fra, eller til `fallback` hvis det ikke finnes noe «der».
 *
 *  Skjemaet for ny utgift åpnes fra både Oversikt og Utgifter, og årsrapporten
 *  fra Rapporter. En fast «tilbake til forsiden» sendte deg feil sted halve
 *  tiden. Åpnet du siden direkte (fra en lenke eller hjemskjermen), er
 *  historikken tom, og da ville et vanlig «tilbake» tatt deg ut av appen. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return () => {
    if (location.key !== 'default') navigate(-1)
    else navigate(fallback, { replace: true })
  }
}
