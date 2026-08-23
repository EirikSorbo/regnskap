import { useState, type ComponentProps } from 'react'
import { cleanDecimalInput, decimalText, parseDecimal } from '../lib/format'

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  value: number
  onChange: (n: number) => void
}

/** Et tallfelt som lar deg skrive tallet slik du sier det.
 *
 *  To ting sto i veien før, og begge kom av `type="number"` med tallet selv som
 *  verdi:
 *
 *  1. Nullen. Feltet viste 0, og React skriver ikke tilbake i et number-felt
 *     når teksten der og verdien er tallmessig LIKE («05» == 5). Nullen ble
 *     derfor stående foran alt du skrev, helt til du slettet den for hånd.
 *  2. Kommaet. Et norsk telefontastatur har komma, ikke punktum, og et
 *     number-felt kaster komma på gulvet: «12,50» kom aldri inn.
 *
 *  Løsningen er å la feltet eie TEKSTEN sin, og bare melde tallet oppover.
 *  `inputMode="decimal"` gir fortsatt talltastaturet på telefonen. */
export function NumberInput({ value, onChange, onBlur, ...rest }: Props) {
  const [text, setText] = useState(() => decimalText(value))
  const [seen, setSeen] = useState(value)

  // Følg verdien når den endres UTENFRA (en kladd som lastes inn), men ikke når
  // den nettopp kom herfra: da ville «12,» blitt vasket til «12» midt i
  // innskrivingen, og desimalen vært umulig å skrive.
  if (value !== seen) {
    setSeen(value)
    if (parseDecimal(text) !== value) setText(decimalText(value))
  }

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={text}
      onChange={e => {
        const t = cleanDecimalInput(e.target.value)
        const n = parseDecimal(t)
        setText(t)
        setSeen(n)
        onChange(n)
      }}
      onBlur={e => {
        setText(decimalText(parseDecimal(text)))
        onBlur?.(e)
      }}
    />
  )
}
