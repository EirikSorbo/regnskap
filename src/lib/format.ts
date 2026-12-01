// Visningsformat: kroner og norske periodenavn. Kroneformateringen var skrevet
// ut i klartekst rundt 30 steder, og månedslistene fantes i to eksemplarer.

import { format } from 'date-fns'
import { nb } from 'date-fns/locale'

export const MONTHS = ['Januar', 'Februar', 'Mars', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Desember']
export const QUARTERS = ['Q1 (jan–mar)', 'Q2 (apr–jun)', 'Q3 (jul–sep)', 'Q4 (okt–des)']

/** Datoformatering som ALDRI kaster.
 *
 *  `format(new Date(x))` kaster RangeError på en ugyldig dato. Appen gjorde det
 *  19 steder, og siden det skjer under rendring, tok én ødelagt dato fra en
 *  import med seg hele skjermen. Her får du en strek i stedet, og resten av
 *  siden står. */
export function fmtDate(iso: string | undefined | null, pattern = 'd. MMM yyyy'): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return format(d, pattern, { locale: nb })
}

/** «1 utgift», ikke «1 utgifter». Brukes av Oversikt og årsavslutningen, som
 *  ellers hadde hver sin kopi. */
export function antall(n: number, ental: string, flertall: string): string {
  return `${n} ${n === 1 ? ental : flertall}`
}

export function kr(n: number): string {
  return n.toLocaleString('nb-NO', { style: 'currency', currency: 'NOK' })
}

/** Tall uten valutasymbol, uten desimaler (oversikts- og rapportkolonner). */
export function krInt(n: number): string {
  return n.toLocaleString('nb-NO', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

/** Kroner på fakturaer, der beløpene alltid er hele.
 *
 *  Viser ingen ører når beløpet er helt, men tar dem MED hvis de finnes.
 *  Å runde av ville vært å oppgi et annet beløp enn det som faktisk kreves,
 *  og en faktura er et betalingskrav. */
export function krExact(n: number): string {
  const helt = Math.round(n * 100) % 100 === 0
  return n.toLocaleString('nb-NO', {
    style: 'currency', currency: 'NOK',
    minimumFractionDigits: helt ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

/** Tall uten valutasymbol, alltid to desimaler (rapportens beløpskolonner). */
export function kr2(n: number): string {
  return n.toLocaleString('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Leser et tall slik det faktisk BLIR skrevet inn: med komma eller punktum
 *  som desimalskille, og med mellomrom mellom tusenene.
 *
 *  Feltene sto før på `type="number"`. Da avviser nettleseren komma, og på en
 *  norsk telefon er komma det eneste desimaltegnet på tastaturet: «12,50» kom
 *  aldri inn i feltet. Uleselig eller tomt gir 0, som er det samme som
 *  `parseFloat(...) || 0` gjorde. */
export function parseDecimal(text: string): number {
  const cleaned = text.replace(/\s/g, '').replace(',', '.')
  const n = parseFloat(cleaned)
  return Number.isFinite(n) ? n : 0
}

/** Motsatt vei: tallet slik det skal STÅ i et innskrivingsfelt. Komma, ingen
 *  tusenskille, og 0 blir tomt — feltet skal ikke ha en nulle du må slette før
 *  du får skrevet beløpet. */
export function decimalText(n: number): string {
  if (!Number.isFinite(n) || n === 0) return ''
  return String(n).replace('.', ',')
}

/** Rensker det som skrives inn i et tallfelt mens det skrives: bare siffer og
 *  ETT desimalskille slipper gjennom, og en innledende null foran et siffer
 *  faller bort («05» blir «5», mens «0,5» får beholde nullen sin).
 *
 *  Nullen var den irriterende: feltet sto på 0, og skrev du 500 i det, ble det
 *  stående «0500». */
export function cleanDecimalInput(raw: string): string {
  const kept = raw.replace(/[^\d.,]/g, '').replace(/^0+(?=\d)/, '')
  const first = kept.search(/[.,]/)
  if (first === -1) return kept
  return kept.slice(0, first + 1) + kept.slice(first + 1).replace(/[.,]/g, '')
}
