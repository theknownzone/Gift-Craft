import { useEffect, useRef, useState } from 'react'
import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'

type Props = {
  value: string
  format?: 'code128' | 'qr'
  height?: number
  /** Show the digits under the bars, like a printed till slip. */
  showValue?: boolean
  className?: string
}

/**
 * A real, scannable symbol rendered from the code itself — Code 128 for tills
 * that scan bars, QR for the ones with a camera.
 */
export function Barcode({ value, format = 'code128', height = 64, showValue = false, className }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [qr, setQr] = useState('')

  useEffect(() => {
    if (!value) return
    if (format === 'qr') {
      let alive = true
      QRCode.toString(value, {
        type: 'svg',
        margin: 0,
        errorCorrectionLevel: 'M',
        color: { dark: '#1E1710', light: '#00000000' },
      })
        .then((markup) => {
          if (alive) setQr(markup)
        })
        .catch(() => setQr(''))
      return () => {
        alive = false
      }
    }
    const node = svgRef.current
    if (!node) return
    try {
      JsBarcode(node, value, {
        format: 'CODE128',
        displayValue: showValue,
        height,
        width: 1.7,
        margin: 0,
        font: 'Geist Mono, monospace',
        fontSize: 13,
        textMargin: 4,
        background: 'transparent',
        lineColor: 'currentColor',
      })
    } catch {
      node.innerHTML = ''
    }
    return undefined
  }, [value, format, height, showValue])

  if (!value) return null

  if (format === 'qr') {
    if (!qr) return <div className={`barcode barcode--qr is-loading ${className ?? ''}`} aria-hidden="true" />
    return (
      <div
        className={`barcode barcode--qr ${className ?? ''}`}
        role="img"
        aria-label={`QR code, voucher ending ${value.slice(-2)}`}
        dangerouslySetInnerHTML={{ __html: qr }}
      />
    )
  }

  return (
    <svg
      ref={svgRef}
      className={`barcode barcode--code128 ${className ?? ''}`}
      role="img"
      aria-label={`Barcode, voucher ending ${value.slice(-2)}`}
    />
  )
}
