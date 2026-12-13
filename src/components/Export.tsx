import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Download, Printer, Share2, Link2, Loader2 } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useStore } from '@/store/AppStore'
import type { SharePayload } from '@/backend/types'
import { Button } from './ui'
import { useToast } from './Toast'

/**
 * Export pipeline: printable React content is rendered into an off-screen A4-width container (#print-root).
 *  - Print: the browser prints only #print-root (see @media print in index.css). Native text, perfect RTL.
 *  - PDF: html2canvas-pro rasterises the container (the browser shapes Persian text correctly), and jsPDF
 *    paginates it, breaking pages between [data-pdf-block] elements so tables/cards are not cut in half.
 */

interface Ctx {
  render: (node: ReactNode) => Promise<HTMLElement>
  clear: () => void
}
const ExportCtx = createContext<Ctx | null>(null)

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)))

export function ExportProvider({ children }: { children: ReactNode }) {
  const [node, setNode] = useState<ReactNode>(null)
  const ref = useRef<HTMLDivElement>(null)
  const { dir, lang } = useI18n()
  const render = useCallback(async (n: ReactNode) => {
    setNode(n)
    await nextFrame()
    await nextFrame()
    await document.fonts?.ready
    await new Promise((r) => setTimeout(r, 60))
    return ref.current!
  }, [])
  const clear = useCallback(() => setNode(null), [])
  return (
    <ExportCtx.Provider value={{ render, clear }}>
      {children}
      {createPortal(
        <div id="print-root" ref={ref} dir={dir} lang={lang} className={lang === 'fa' ? 'font-fa' : ''} style={{ position: 'fixed', left: -12000, top: 0, width: 794, background: 'white', color: '#0f172a', opacity: node ? 1 : 0, pointerEvents: 'none' }}>
          {node}
        </div>,
        document.body,
      )}
    </ExportCtx.Provider>
  )
}

export function useExporter() {
  const c = useContext(ExportCtx)
  if (!c) throw new Error('ExportProvider missing')
  return c
}

export async function elementToPdf(el: HTMLElement): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')])
  const scale = 2
  const canvas = await html2canvas(el, { scale, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 794 })
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const margin = 28
  const usableW = pageW - margin * 2
  const usableH = pageH - margin * 2
  const pxPerPt = canvas.width / usableW
  const pagePx = usableH * pxPerPt
  // Candidate break points (canvas px) at the bottom of every block.
  const top = el.getBoundingClientRect().top
  const breaks = [...el.querySelectorAll('[data-pdf-block]')].map((b) => (b.getBoundingClientRect().bottom - top) * scale).sort((a, b) => a - b)
  const slices: [number, number][] = []
  let y = 0
  while (y < canvas.height - 2) {
    let end = Math.min(canvas.height, y + pagePx)
    if (end < canvas.height) {
      const candidates = breaks.filter((b) => b > y + pagePx * 0.35 && b <= end)
      if (candidates.length) end = candidates[candidates.length - 1]
    }
    slices.push([y, end])
    y = end
  }
  slices.forEach(([s, e], i) => {
    const h = e - s
    const part = document.createElement('canvas')
    part.width = canvas.width
    part.height = h
    part.getContext('2d')!.drawImage(canvas, 0, s, canvas.width, h, 0, 0, canvas.width, h)
    if (i > 0) pdf.addPage()
    pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, usableW, h / pxPerPt)
    pdf.setFontSize(8)
    pdf.setTextColor(148)
    pdf.text(`SmartFit Nutrition · imankiani.com · ${i + 1}/${slices.length}`, pageW / 2, pageH - 12, { align: 'center' })
  })
  return pdf.output('blob')
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function ExportBar({ build, filename, share, compact }: { build: () => ReactNode; filename: string; share?: Omit<SharePayload, 'createdAt' | 'lang'>; compact?: boolean }) {
  const { t, lang } = useI18n()
  const { render, clear } = useExporter()
  const { backend, user, data } = useStore()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (kind: 'pdf' | 'print' | 'share') => {
    setBusy(kind)
    try {
      const el = await render(build())
      if (kind === 'print') {
        window.print()
      } else {
        const blob = await elementToPdf(el)
        const name = `${filename}.pdf`
        if (kind === 'share') {
          const file = new File([blob], name, { type: 'application/pdf' })
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file], title: name })
          } else {
            downloadBlob(blob, name)
            toast(t('export.shareFallback'), 'info')
          }
        } else {
          downloadBlob(blob, name)
          toast(t('export.downloaded'))
        }
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') {
        console.error(e)
        toast(t('export.error'), 'error')
      }
    } finally {
      clear()
      setBusy(null)
    }
  }

  const link = async () => {
    if (!share || !backend || !user) return
    if (!data.settings.allowShareLinks) {
      toast(t('share.disabled'), 'info')
      return
    }
    setBusy('link')
    try {
      const url = await backend.createShare(user.id, { ...share, lang, createdAt: new Date().toISOString() }, 30)
      await navigator.clipboard?.writeText(url).catch(() => {})
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ url, title: share.title }).catch(() => {})
      toast(t('share.copied'))
    } catch (e) {
      console.error(e)
      toast(t('export.error'), 'error')
    } finally {
      setBusy(null)
    }
  }

  const icon = (k: string, I: typeof Download) => (busy === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <I className="h-4 w-4" />)
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={() => run('pdf')} disabled={!!busy} data-testid="export-pdf">
        {icon('pdf', Download)}
        {!compact && t('export.pdf')}
      </Button>
      <Button variant="outline" size="sm" onClick={() => run('print')} disabled={!!busy}>
        {icon('print', Printer)}
        {!compact && t('export.print')}
      </Button>
      <Button variant="outline" size="sm" onClick={() => run('share')} disabled={!!busy}>
        {icon('share', Share2)}
        {!compact && t('export.share')}
      </Button>
      {share && (
        <Button variant="outline" size="sm" onClick={link} disabled={!!busy} title={t('share.linkHint')}>
          {icon('link', Link2)}
          {!compact && t('share.link')}
        </Button>
      )}
    </div>
  )
}
