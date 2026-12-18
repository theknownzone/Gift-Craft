import { useEffect, useSyncExternalStore, useState } from 'react'
import type { Translate } from '../lib/i18n'
import { APP_VERSION, UPDATE_REPO, checkForUpdate, downloadApk } from '../lib/updates'
import type { CheckResult, Release } from '../lib/updates'
import { DownloadIcon, RefreshIcon } from './Icons'

/**
 * Settings > App updates. A check runs only when asked, never at startup, so a
 * slow or missing network can never hold the app up. On Android the finished
 * file is handed to the installer intent; the OS itself refuses an APK signed
 * with a different key, which is the signature check that matters.
 */

type Phase =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'available'; release: Release }
  | { kind: 'downloading'; release: Release; received: number; total: number }
  | { kind: 'ready'; release: Release; url: string; verified: boolean }
  | { kind: 'later'; release: Release }
  | { kind: 'error'; message: string }

const LATER_KEY = 'cc.update.later'

declare global {
  interface Window {
    /** Native bridge. A WebView cannot hand a blob: URL to the installer, so
     *  the APK shell downloads the release itself and calls back into the page. */
    CardCrateUpdates?: {
      download: (url: string, digest: string | null, name: string) => void
      installReady?:()=>void
      takeOpen?:()=>boolean
      alertsEnabled?:()=>boolean
      latestTag?:()=>string
      refreshRelease?:()=>void
      testAlert?:()=>void
      alertsAllowed?:()=>boolean
      setAlerts?:(on:boolean)=>void
      alertSettings?:()=>void
      requestAlerts?:()=>void
      cancel: () => void
    }
    __ccUpdateProgress?: (received: number, total: number) => void
    __ccUpdateDone?: () => void
    __ccUpdateFailed?: (message: string) => void
  }
}

function clearNative(): void {
  delete window.__ccUpdateProgress
  delete window.__ccUpdateDone
  delete window.__ccUpdateFailed
}

// React Activity hides the settings tree when switching tabs. The transfer owns
// its callbacks so returning to Settings always shows the latest byte count.
let current:Phase={kind:'idle'}
const abort:{current:AbortController|null}={current:null}
const listeners=new Set<()=>void>()
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
let watchdog:ReturnType<typeof setTimeout>|undefined
function setPhase(next:Phase){
  clearTimeout(watchdog)
  if(current.kind==='ready' && current.url.startsWith('blob:'))URL.revokeObjectURL(current.url)
  current=next
  if(next.kind==='checking'||next.kind==='downloading'){
    watchdog=setTimeout(()=>{
      if(current!==next)return
      abort.current?.abort()
      clearNative()
      if(next.kind==='downloading')window.CardCrateUpdates?.cancel()
      setPhase({kind:'error',message:'No network response. Check your connection and retry.'})
    },next.kind==='checking'?20000:45000)
  }
  listeners.forEach(fn=>fn())
}
export function AppUpdates({ t }: { t: Translate }) {
  const phase=useSyncExternalStore(subscribe,()=>current)
  const bridge=window.CardCrateUpdates
  const [enabled,setEnabled]=useState(()=>!!bridge?.alertsEnabled?.())
  const [allowed,setAllowed]=useState(()=>!!bridge?.alertsAllowed?.())
  const hi=document.documentElement.lang==='hi'
  useEffect(()=>{
    const refresh=()=>{setAllowed(!!bridge?.alertsAllowed?.());setEnabled(!!bridge?.alertsEnabled?.())}
    refresh()
    window.addEventListener('crate-permission',refresh)
    window.addEventListener('crate-resume',refresh)
    return ()=>{window.removeEventListener('crate-permission',refresh);window.removeEventListener('crate-resume',refresh)}
  },[bridge])

  const check = async () => {
    if(current.kind==='downloading'||current.kind==='checking')return
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setPhase({ kind: 'checking' })
    try {
      const result: CheckResult = await checkForUpdate(APP_VERSION, controller.signal)
      if(controller.signal.aborted)return
      if (result.kind === 'available') {
        const later = window.localStorage.getItem(LATER_KEY)
        setPhase(later === result.release.tag ? { kind: 'later', release: result.release } : { kind: 'available', release: result.release })
      } else if (result.kind === 'current') {
        setPhase({ kind: 'current' })
      } else {
        setPhase({ kind: 'error', message: result.message })
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setPhase({ kind: 'error', message: 'Check stopped unexpectedly' })
    }
  }

  const startDownload = (release: Release) => {
    if (!release.apk) return
    const asset = release.apk
    const bridge = window.CardCrateUpdates
    if (bridge) {
      setPhase({ kind: 'downloading', release, received: 0, total: asset.size })
      window.__ccUpdateProgress = (received, total) =>
        setPhase({ kind: 'downloading', release, received, total: total || asset.size })
      window.__ccUpdateDone = () => {
        clearNative()
        setPhase({ kind: 'ready', release, url: asset.url, verified: Boolean(asset.digest) })
      }
      window.__ccUpdateFailed = (message) => {
        clearNative()
        setPhase({ kind: 'error', message })
      }
      try{bridge.download(asset.url, asset.digest, asset.name)}
      catch{clearNative();setPhase({kind:'error',message:'Could not start download. Retry.'})}
      return
    }
    const controller = new AbortController()
    abort.current = controller
    setPhase({ kind: 'downloading', release, received: 0, total: release.apk.size })
    void (async () => {
      try {
        const { blob, verified } = await downloadApk(
          asset,
          (received, total) => setPhase({ kind: 'downloading', release, received, total }),
          controller.signal,
        )
        setPhase({ kind: 'ready', release, url: URL.createObjectURL(blob), verified })
      } catch (error) {
        if(controller.signal.aborted)return
      if (error instanceof DOMException && error.name === 'AbortError') {
          setPhase({ kind: 'available', release })
          return
        }
        setPhase({ kind: 'error', message: error instanceof Error ? error.message : 'Download failed' })
      }
    })()
  }

  useEffect(()=>{
    const review=()=>{
      if(!sessionStorage.getItem('cc.update.open'))return
      sessionStorage.removeItem('cc.update.open')
      const group=document.getElementById('set-updates')
      group?.setAttribute('open','')
      group?.scrollIntoView({block:'center'})
      void check()
    }
    window.addEventListener('crate-update-review',review)
    const timer=window.setTimeout(review,240)
    return ()=>{clearTimeout(timer);window.removeEventListener('crate-update-review',review)}
  },[])
  const later = (release: Release) => {
    window.localStorage.setItem(LATER_KEY, release.tag)
    setPhase({ kind: 'later', release })
  }

  return (
    <div className="updates">
      {bridge?.alertsAllowed && <div className="updates__alerts">
        <div><strong>{hi?'अपडेट की सूचना':'Update alerts'}</strong>
        <p>{!enabled?(hi?'बंद':'Off'):allowed?(hi?'हर नए वर्ज़न पर एक बार':'Once per new version'):(hi?'अनुमति दें':'Permission needed')}</p></div>
        <button type="button" className="btn btn--ghost" onClick={()=>{
          const on=!enabled||!allowed
          setEnabled(on)
          bridge.setAlerts?.(on)
          if(on&&!allowed)bridge.requestAlerts?.()
        }}>{enabled&&allowed?(hi?'बंद करें':'Turn off'):(hi?'चालू करें':'Enable')}</button>
        {enabled&&allowed&&bridge.testAlert&&<button type="button" className="link" onClick={()=>bridge.testAlert?.()}>{hi?'टेस्ट करें':'Test alert'}</button>}
        {!allowed&&<button type="button" className="link" onClick={()=>bridge.alertSettings?.()}>{hi?'फ़ोन सेटिंग':'Phone settings'}</button>}
      </div>}
      <div className="updates__row">
        <span className="updates__installed">
          <span className="updates__label">{t('updates.installed')}</span>
          <b>{APP_VERSION}</b>
        </span>
        <button
          type="button"
          className="btn btn--ghost updates__check"
          onClick={() => void check()}
          disabled={phase.kind === 'checking' || phase.kind === 'downloading'}
        >
          <RefreshIcon size={16} />
          {phase.kind === 'checking' ? t('updates.checking') : t('updates.check')}
        </button>
      </div>

      {phase.kind === 'current' && (
        <p className="updates__note" role="status">
          {t('updates.current')}
        </p>
      )}

      {phase.kind === 'error' && (
        <div className="updates__panel updates__panel--error" role="alert">
          <p>{phase.message}</p>
          <p className="updates__honest">{t('updates.honest')}</p>
          <button type="button" className="btn btn--ghost" onClick={() => void check()}>
            {t('updates.retry')}
          </button>
        </div>
      )}

      {(phase.kind === 'available' || phase.kind === 'later') && (
        <div className="updates__panel">
          <p className="updates__version">
            {t('updates.available')} <b>{phase.release.version}</b>
            {phase.release.publishedAt ? (
              <span className="updates__date">
                {' '}
                · {new Date(phase.release.publishedAt).toLocaleDateString()}
              </span>
            ) : null}
          </p>
          {phase.release.notes && <p className="updates__notes">{phase.release.notes}</p>}
          <div className="updates__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void startDownload(phase.release)}
              disabled={!phase.release.apk}
            >
              <DownloadIcon size={16} /> {t('updates.now')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => later(phase.release)}>
              {t('updates.later')}
            </button>
          </div>
          {!phase.release.apk && <p className="updates__honest">{t('updates.noApk')}</p>}
        </div>
      )}

      {phase.kind === 'downloading' && (
        <div className="updates__panel">
          <p className="updates__version">
            {t('updates.downloading')} <b>{phase.release.version}</b>
          </p>
          <p className="transfer-bytes" role="status">
            {phase.received===0 ? (hi?'कनेक्ट हो रहा है…':'Connecting…') :
              (phase.received/1048576).toFixed(2)+' MB'}
            {phase.total>0 && phase.received>0 && ' / '+(phase.total/1048576).toFixed(2)+' MB · '+Math.min(100,Math.floor(phase.received*100/phase.total))+'%'}
            {phase.total>0 && phase.received>=phase.total && (hi?' · जाँच…':' · Verifying…')}
          </p>
          <div
            className="updates__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={phase.total&&phase.received ? Math.min(100,Math.floor(phase.received*100/phase.total)) : undefined}
            aria-label={t('updates.downloading')}
          >
            <span style={{ width: `${phase.total ? Math.min(100, (phase.received / phase.total) * 100) : 6}%` }} />
          </div>
          <div className="updates__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                window.CardCrateUpdates?.cancel()
                clearNative()
                abort.current?.abort()
                setPhase({ kind: 'available', release: phase.release })
              }}
            >
              {t('updates.cancel')}
            </button>
          </div>
        </div>
      )}

      {phase.kind === 'ready' && (
        <div className="updates__panel">
          <p className="updates__version">
            {t('updates.ready')} <b>{phase.release.version}</b>
          </p>
          <p className="updates__honest">
            {phase.verified ? t('updates.verified') : t('updates.unverified')}
          </p>
          <div className="updates__actions">
            {bridge?.installReady ? <button className="btn btn--primary" type="button" onClick={()=>bridge.installReady?.()}>{t('updates.install')}</button> :
            <a className="btn btn--primary" href={phase.url} download={phase.release.apk?.name}>
              {t('updates.install')}
            </a>}
            <a className="btn btn--ghost" href={phase.release.pageUrl} target="_blank" rel="noreferrer">
              {t('updates.notes')}
            </a>
          </div>
        </div>
      )}

      <p className="updates__repo">
        {t('updates.source')} <code>{UPDATE_REPO}</code>
      </p>
    </div>
  )
}
