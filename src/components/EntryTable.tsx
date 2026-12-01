import { useState } from 'react'
import { type Entry, type ReceiptEntry, type DrivingEntry, getImageUrls, getImagePaths } from '../types'
import { kr, fmtDate } from '../lib/format'
import { AttachmentModal } from './AttachmentModal'
import { IconPaperclip, IconPencil, IconTrash } from './icons'

/** Utgiftene som tabell, for skjermer med plass til det.
 *
 *  På telefonen er kort riktig: én ting per linje, stort nok for en tommel. På
 *  en stor skjerm leses kolonner raskere, fordi øyet kan gå rett nedover dato,
 *  post eller beløp. Begge viser de samme radene; siden velger hvilken som vises
 *  ut fra bredden.
 *
 *  Et trykk på raden åpner oppføringen for redigering. Bindersen og knappene
 *  til høyre stopper trykket, så de ikke åpner skjemaet i tillegg. */
export function EntryTable({ entries, onEdit, onDelete, getAmount, emptyText }: {
  entries: Entry[]
  onEdit: (e: Entry) => void
  onDelete: (e: Entry) => void
  getAmount: (e: Entry) => number
  emptyText?: string
}) {
  const [vist, setVist] = useState<{ paths: string[]; urls: string[] } | null>(null)

  if (entries.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400">
        <p className="text-sm">{emptyText ?? 'Ingen oppføringer dette året ennå.'}</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden">
      {vist && <AttachmentModal paths={vist.paths} urls={vist.urls} onClose={() => setVist(null)} />}
      <table className="w-full table-fixed text-sm">
        <thead className="bg-slate-50 border-b border-slate-100">
          <tr className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            <th className="text-left px-4 py-2.5 w-24">Dato</th>
            <th className="text-left py-2.5 pr-4">Beskrivelse</th>
            <th className="text-left py-2.5 pr-4 w-56">Post</th>
            <th className="text-right py-2.5 pr-2 w-28">Beløp</th>
            <th className="w-10"><span className="sr-only">Vedlegg</span></th>
            <th className="w-20"><span className="sr-only">Handlinger</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map(e => {
            const isDriving = e.entryType === 'driving'
            const d = isDriving ? (e as DrivingEntry) : null
            const vedlegg = isDriving ? [] : getImageUrls(e as ReceiptEntry)
            const stier = isDriving ? [] : getImagePaths(e as ReceiptEntry)
            const km = d ? (d.tripType === 'return' ? d.distance * 2 : d.distance) : 0
            return (
              <tr key={e.id} onClick={() => onEdit(e)} className="hover:bg-slate-50 cursor-pointer">
                <td className="px-4 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">{fmtDate(e.date, 'd. MMM')}</td>
                <td className="py-2.5 pr-4">
                  <p className="text-slate-800 truncate">
                    {d ? `${d.from} → ${d.to}${d.tripType === 'return' ? ' (t/r)' : ''}` : (e.description || e.category.label)}
                  </p>
                  {d && <p className="text-xs text-slate-400">{km} km{d.passengers > 0 ? ` · ${d.passengers} passasjer${d.passengers > 1 ? 'er' : ''}` : ''}</p>}
                </td>
                <td className="py-2.5 pr-4 text-slate-500 truncate">
                  <span className="font-mono text-xs text-slate-400 mr-1.5">{e.category.post}</span>
                  {e.category.label}
                </td>
                <td className="py-2.5 pr-2 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">{kr(getAmount(e))}</td>
                <td className="py-2.5 text-center">
                  {vedlegg.length > 0 && (
                    <button type="button" title="Åpne vedlegget"
                      onClick={ev => { ev.stopPropagation(); setVist({ paths: stier, urls: vedlegg }) }}
                      className="inline-flex items-center gap-0.5 p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition">
                      <IconPaperclip />
                      {vedlegg.length > 1 && <span className="text-[10px] font-semibold">{vedlegg.length}</span>}
                    </button>
                  )}
                </td>
                <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                  <button type="button" title="Rediger"
                    onClick={ev => { ev.stopPropagation(); onEdit(e) }}
                    className="p-1.5 rounded text-slate-300 hover:text-slate-700 hover:bg-slate-100 transition">
                    <IconPencil />
                  </button>
                  <button type="button" title="Slett"
                    onClick={ev => { ev.stopPropagation(); onDelete(e) }}
                    className="p-1.5 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition">
                    <IconTrash />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
