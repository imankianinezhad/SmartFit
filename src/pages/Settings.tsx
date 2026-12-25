import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutGrid, UserRound, Languages, Palette, Bell, Link2, Database, Download, Upload, Trash2, Cloud, CloudOff, Sparkles, ShieldCheck, Info } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useStore } from '@/store/AppStore'
import { useTheme } from '@/components/Theme'
import { Button, Card, CardBody, CardHeader, Modal, Notice, PageHeader, Switch, Tabs } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { migrate } from '@/backend/defaults'
import { buildDemoData } from '@/store/demo'
import type { UserData } from '@/types'
import { useUiMode } from '@/hooks/useUiMode'
import { SUITE, WORKOUT_URL } from '@/lib/suite'

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n()
  const { theme, setTheme } = useTheme()
  const { data, update, backend, user, replaceAll, signOut } = useStore()
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'delete' | 'demo' | null>(null)
  const [mode, setMode] = useUiMode()

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: 'smartfit', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `smartfit-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importJson = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text())
      const d = parsed?.data ?? parsed
      if (typeof d !== 'object' || !('foodLog' in d)) throw new Error('bad')
      replaceAll(migrate(d as Partial<UserData>))
      toast(t('settings.imported'))
    } catch {
      toast(t('settings.importError'), 'error')
    }
  }
  const notif = async (v: boolean) => {
    if (v && 'Notification' in window) {
      const p = await Notification.requestPermission()
      if (p !== 'granted') return toast(t('settings.notifDenied'), 'error')
    }
    update(['settings'], (d) => ({ ...d, settings: { ...d.settings, notifications: v } }))
  }
  const share = async (v: boolean) => {
    update(['settings'], (d) => ({ ...d, settings: { ...d.settings, allowShareLinks: v } }))
    if (!v && backend && user) await backend.revokeShares(user.id)
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t('settings.title')} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="md:col-span-2" data-testid="mode-card">
          <CardHeader icon={<LayoutGrid className="h-5 w-5" />} title={t('mode.title')} subtitle={t('mode.sub')} />
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs value={mode} onChange={setMode} items={[{ value: 'simple', label: t('mode.simple') }, { value: 'full', label: t('mode.full') }]} />
            <Link to={mode === 'simple' ? '/preferences' : '/profile'}><Button variant="outline"><UserRound className="h-4 w-4" />{t('settings.editPrefs')}</Button></Link>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Languages className="h-5 w-5" />} title={t('settings.language')} subtitle={t('settings.languageSub')} />
          <CardBody><Tabs value={lang} onChange={setLang} items={[{ value: 'en', label: 'English' }, { value: 'fa', label: <span className="font-fa">فارسی</span> }]} /></CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Palette className="h-5 w-5" />} title={t('settings.theme')} />
          <CardBody><Tabs value={theme} onChange={setTheme} items={[{ value: 'light', label: t('settings.light') }, { value: 'dark', label: t('settings.dark') }, { value: 'system', label: t('settings.system') }]} /></CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Bell className="h-5 w-5" />} title={t('settings.notifications')} subtitle={t('settings.notificationsSub')} />
          <CardBody><Switch checked={data.settings.notifications} onChange={notif} label={t('settings.enableNotif')} /></CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Link2 className="h-5 w-5" />} title={t('settings.shareLinks')} subtitle={t('settings.shareLinksSub')} />
          <CardBody className="space-y-2">
            <Switch checked={data.settings.allowShareLinks} onChange={share} label={t('settings.allowShare')} />
            <p className="text-xs text-slate-500">{backend?.mode === 'supabase' ? t('settings.shareSupabase') : t('settings.shareLocal')}</p>
          </CardBody>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader icon={<Database className="h-5 w-5" />} title={t('settings.data')} subtitle={t('settings.dataSub')} />
          <CardBody className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              {backend?.mode === 'supabase' ? <Cloud className="h-4 w-4 text-brand-600" /> : <CloudOff className="h-4 w-4 text-slate-500" />}
              {backend?.mode === 'supabase' ? t('settings.backendSupabase') : t('settings.backendLocal')}
            </div>
            {backend?.mode === 'local' && <Notice tone="blue" icon={<Info className="h-4 w-4" />}>{t('settings.localExplain')}</Notice>}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={exportJson}><Download className="h-4 w-4" />{t('settings.export')}</Button>
              <Button variant="outline" onClick={() => file.current?.click()}><Upload className="h-4 w-4" />{t('settings.import')}</Button>
              <input ref={file} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
              <Button variant="outline" onClick={() => setConfirm('demo')}><Sparkles className="h-4 w-4" />{t('settings.loadDemo')}</Button>
              <Button variant="danger" onClick={() => setConfirm('delete')}><Trash2 className="h-4 w-4" />{t(SUITE ? 'suite.delete' : 'settings.deleteAll')}</Button>
            </div>
          </CardBody>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader icon={<ShieldCheck className="h-5 w-5" />} title={t('settings.about')} />
          <CardBody className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <p>{t('settings.aboutText')}</p>
            <p>{t('app.developer')}: <b>Iman Kiani</b> · <a href="https://imankiani.com" target="_blank" rel="noreferrer" className="text-brand-600">imankiani.com</a></p>
            <p className="text-xs text-slate-500">{t('settings.sources')}</p>
          </CardBody>
        </Card>
      </div>
      <Modal open={confirm === 'delete'} onClose={() => setConfirm(null)} title={t(SUITE ? 'suite.delete' : 'settings.deleteAll')} footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>{t('common.cancel')}</Button><Button variant="danger" onClick={async () => { if (backend && user) { try { await backend.deleteAllData(user.id) } catch { return toast(t('common.saveError'), 'error') } if (SUITE) location.assign(WORKOUT_URL); else await signOut() } }}>{t('common.delete')}</Button></>}>
        <p className="text-sm">{t(SUITE ? 'suite.deleteConfirm' : 'settings.deleteConfirm')}</p>
      </Modal>
      <Modal open={confirm === 'demo'} onClose={() => setConfirm(null)} title={t('settings.loadDemo')} footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>{t('common.cancel')}</Button><Button onClick={() => { replaceAll(buildDemoData(lang)); setConfirm(null); toast(t('settings.demoLoaded')) }}>{t('common.confirm')}</Button></>}>
        <p className="text-sm">{t('settings.demoConfirm')}</p>
      </Modal>
    </div>
  )
}
