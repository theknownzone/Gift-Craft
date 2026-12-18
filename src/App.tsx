import { copyText } from './lib/clipboard'
import { CATEGORY_COVERS } from './lib/art'
import { Activity, useLayoutEffect, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Category, GiftCard, Page, Settings, View } from './types'
import { CATEGORIES } from './types'
import {
  daysUntil, formatDate,
  isoToday,
  money,
  normalizeCard,
  normalizeCode,
  seedCards,
  setCurrency,
} from './lib/cards'
import { commitLock,readMeta,writeMeta,clearEverything, readCards, readSealed, writeCards, writeSealed } from './lib/db'
import { prewarmOcr } from './lib/ocr'
import { DEFAULT_SETTINGS, applyFeel, applyTheme, readSettings, writeSettings } from './lib/settings'
import { feedback, sound, setSenses } from './lib/feedback'
import { openJson, sealJson } from './lib/crypto'
import {
  biometricUnlock,
  createLock,
  enrolBiometric,
  readLock,
  setAutoLockMinutes,
  unlockWithPin,
  type LockConfig,
} from './lib/lock'
import { allowed, askNotificationPermission, fireReminders, notifySaved, sendTestNotification } from './lib/notify'
import { totals as computeTotals } from './lib/insights'
import { brandFolders, sortFolders, type BrandFolder } from './lib/folders'
import { BAND_META, bandCardCounts, categoryBands, folderCategory } from './lib/categories'
import { shelfDepth, shelfNav, type ShelfNav, type ShelfNavAction } from './lib/shelfNav'
import { makeSpend } from './lib/planner'
import { createT } from './lib/i18n'
import { cardsToCsv, cardsToText, downloadFile, mergeBackup, makeBackup, parseBackup } from './lib/backup'
import { looksEncrypted, makeEncryptedBackup, parseCsv, parseEncryptedBackup } from './lib/transfer'
import { CrateMark } from './components/Logo'
import { groupByDate, groupByStore, pageOf, pinnedFirst } from './lib/shelf'
import { cardMatches, isEmptyQuery, parseQuery } from './lib/query'
import { Cover } from './components/Pulse'
import { HomePage } from './components/HomePage'
import { InsightsPage } from './components/InsightsPage'
import { SettingsPage } from './components/SettingsPage'
import { VoucherTicket } from './components/VoucherTicket'
import { BrandFolders } from './components/BrandFolders'
import { FiltersSheet } from './components/FiltersSheet'
import { CardDrawer } from './components/CardDrawer'
import { AddCardDialog } from './components/AddCardDialog'
import { ScanDialog } from './components/ScanDialog'
import { EditCardDialog } from './components/EditCardDialog'
import { SpendPlanner } from './components/SpendPlanner'
import { CommandPalette, type PaletteAction } from './components/CommandPalette'
import { LockScreen } from './components/LockScreen'
import { LockSetup } from './components/LockSetup'
import { CsvImport } from './components/CsvImport'
import { ImportVouchers } from './components/ImportVouchers'
import { ShelfPane } from './components/ShelfPane'
import { claimFull, closeUnknown as closeUnknownCard, undoSpend } from './lib/spend'
import { nextVoucher } from './lib/nextVoucher'
import { closeAllReveals } from './lib/revealGuard'
import {
  importState,protectImports,releaseImports,forgetImports,
  markUndone,
  planUndo,
  pushHistory,
  readPending,
  writePending,
  type ImportRecord,
  type PendingImport,
} from './lib/importHistory'
import type { Draft } from './lib/voucherImport'
import { DoodleScene, TicketStubDoodle } from './components/Doodles'
import { Onboarding } from './components/Onboarding'
import { Unboxing } from './components/Unboxing'
import { mascot, mascotEvent, walletBase } from './lib/mascotState'
import {
  ChartIcon,
  ChevronIcon,
  CloseIcon,
  CommandIcon,
  FilterIcon,
  PasteIcon,
  CopyIcon,
  HomeIcon,
  LockIcon,
  PlusIcon,
  ScanIcon,
  SearchIcon,
  SettingsIcon,
  UploadIcon,
  VaultIcon,
} from './components/Icons'
import {
  HomeTabIcon,
  InsightsTabIcon,
  ScanTabIcon,
  SettingsTabIcon,
  ShelfTabIcon,
} from './components/TabIcons'

type Toast = {
  id: number
  title: string
  detail?: string
  tone: 'ok' | 'celebrate' | 'error'
  undo?: () => void
  /** One extra action, e.g. opening the next voucher from the same merchant. */
  action?: { label: string; run: () => void }
}

type GroupMode = 'none' | 'brand' | 'store' | 'date' | 'category'
type Sort = 'expiry' | 'recent' | 'value' | 'brand'

const PAGES: Page[] = ['home', 'shelf', 'insights', 'settings']
const VIEWS: { key: View }[] = [
  { key: 'all' },
  { key: 'soon' },
  { key: 'expired' },
  { key: 'used' },
  { key: 'archived' },
]
/** Cards are drawn a page at a time so a vault with hundreds stays quick. */
const SHELF_PAGE = 24
/** Inside a store group, this many show before "show all". */
const STORE_PREVIEW = 4

function parseHash(): { page: Page; view: View } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [pagePart, queryPart] = raw.split('?')
  const page = (PAGES as string[]).includes(pagePart) ? (pagePart as Page) : 'home'
  const params = new URLSearchParams(queryPart ?? '')
  const view = params.get('view') as View | null
  return { page, view: view && VIEWS.some((entry) => entry.key === view) ? view : 'all' }
}

/**
 * The telescope scrolls in `.main` on wide screens (the app is a frame, not a
 * page) and in the window on phones. Every saved position has to be read and
 * restored from whichever one is actually scrolling, or Back lands somewhere
 * else entirely.
 */
function scrollBox(): HTMLElement | null {
  let el: HTMLElement | null = document.getElementById('main')
  while (el) {
    const style = window.getComputedStyle(el)
    const scrolls = style.overflowY === 'auto' || style.overflowY === 'scroll'
    if (scrolls && el.scrollHeight > el.clientHeight + 2) return el
    el = el.parentElement
  }
  const doc = document.scrollingElement as HTMLElement | null
  if (doc && doc.scrollHeight > doc.clientHeight + 2) return doc
  return null
}

function readScrollTop(): number {
  const box = scrollBox()
  return box ? box.scrollTop : window.scrollY
}

function writeScrollTop(top: number): void {
  const box = scrollBox()
  if (box) {
    box.scrollTop = top
    /* Chromium drags a clipping container sideways to reveal a control that is
       momentarily out of view, and never scrolls it back: `.main` would stay a
       few dozen pixels to the left, cutting the shelf heading in half. The
       column only scrolls vertically, so its horizontal offset is pinned here. */
    box.scrollLeft = 0
  } else {
    window.scrollTo({ top, left: 0 })
  }
}

function matchesView(card: GiftCard, view: View): boolean {  const days = daysUntil(card.expiry)
  switch (view) {
    case 'soon':
      return card.status === 'active' && days >= 0 && days < 7 && card.value > 0
    case 'expired':
      return card.status === 'active' && days < 0
    case 'used':
      return card.status === 'used'
    case 'archived':
      return card.status === 'archived'
    default:
      return card.status !== 'archived'
  }
}

function useWide(minWidth: number) {
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(min-width: ${minWidth}px)`).matches,
  )
  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${minWidth}px)`)
    const onChange = () => setWide(query.matches)
    query.addEventListener('change', onChange)
    setWide(query.matches)
    return () => query.removeEventListener('change', onChange)
  }, [minWidth])
  return wide
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const [cards, setCards] = useState<GiftCard[]>([])
  const [loading, setLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)

  useEffect(()=>{
    const mask=()=>{if(document.hidden) closeAllReveals()}
    document.addEventListener('visibilitychange',mask)
    return ()=>document.removeEventListener('visibilitychange',mask)
  },[])
  const [page, setPage] = useState<Page>('home')
  const activePage = page
  const [newRelease,setNewRelease]=useState('')
  useEffect(()=>{
    const bridge=window.CardCrateUpdates
    if(!bridge?.latestTag)return
    let timer=0
    const read=()=>setNewRelease(bridge.latestTag?.()??'')
    const refresh=()=>{
      if(document.hidden)return
      read()
      bridge.refreshRelease?.()
      clearTimeout(timer)
      timer=window.setTimeout(read,6000)
    }
    refresh()
    const interval=setInterval(refresh,15*60000)
    window.addEventListener('release-tag',read)
    window.addEventListener('crate-resume',refresh)
    window.addEventListener('crate-permission',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      clearTimeout(timer);clearInterval(interval)
      window.removeEventListener('release-tag',read)
      window.removeEventListener('crate-resume',refresh)
      window.removeEventListener('crate-permission',refresh)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[])
  /* Where the shelf narrows: category, status and order live in the Filters
     sheet beside search. The shelf itself is merchant folders and money, so
     there is no chip wall above the first row. */
  const [view, setView] = useState<View>('all')
  const [folderKey, setFolderKey] = useState<string | null>(null)
  const scrollMemory = useRef(0)
  const pendingFolderScroll = useRef<number | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const typeFilter = 'all'
  const group = 'none' as GroupMode
  const [sort, setSort] = useState<Sort>('expiry')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const layout = 'grid' as 'grid' | 'list' | 'belt'
  const [limit, setLimit] = useState(SHELF_PAGE)
  const [expanded, setExpanded] = useState(false)
  const [searchFocus, setSearchFocus] = useState(false)

  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const shelfWide = useWide(1000)
  const roomySearch = useWide(560)
  const [addOpen, setAddOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [reviewSource, setReviewSource] = useState<File | string>()
  const closeScanner = () => { setScanOpen(false); setReviewSource(undefined) }
  const [importOpen, setImportOpen] = useState(false)
  const [importDrafts, setImportDrafts] = useState<Draft[] | undefined>(undefined)
  const [importPaste, setImportPaste] = useState(false)
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(() => readPending())
  /** >0 for a short while after a batch lands: the pouch cheers, then settles. */
  const [batchPulse, setBatchPulse] = useState(0)
  const [editId, setEditId] = useState<string | null>(null)
  const [plannerOpen, setPlannerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [addBrand, setAddBrand] = useState<string | undefined>(undefined)
  const [csv, setCsv] = useState<{ rows: string[][]; name: string } | null>(null)

  const [lockConfig, setLockConfig] = useState<LockConfig | null>(null)
  const [locked, setLocked] = useState(false)
  const [lockSetup, setLockSetup] = useState<null | 'new' | 'change'>(null)
  const [introOpen, setIntroOpen] = useState(false)
  const [unboxOpen, setUnboxOpen] = useState(false)
  const [introReplay, setIntroReplay] = useState(false)
  const [notifGranted, setNotifGranted] = useState(false)
  const [blurred, setBlurred] = useState(false)

  const [toasts, setToasts] = useState<Toast[]>([])
  /** The card whose USED stamp just landed; cleared when its animation ends. */
  const [stampedId, setStampedId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [freshId, setFreshId] = useState<string | null>(null)

  const keyRef = useRef<CryptoKey | null>(null)
  const allowSave = useRef(false)
  const restoreRef = useRef<HTMLInputElement>(null)
  const csvRef = useRef<HTMLInputElement>(null)
  // Observe actual transitions so repeated taps on the active tab stay quiet.
  const sheet = drawerId || editId || addOpen || scanOpen || importOpen || plannerOpen || paletteOpen || filtersOpen
  const previousView = useRef<{page: Page; sheet: typeof sheet} | null>(null)
  useEffect(() => {
    const prev = previousView.current
    previousView.current = loading || locked || unboxOpen || introOpen ? null : {page, sheet}
    if (!prev || !previousView.current) return
    if (prev.page !== page) feedback('tab')
    else if (prev.sheet !== sheet) sound(sheet ? 'slide' : 'close')
  }, [loading, locked, page, sheet, unboxOpen, introOpen])

  const toastSeq = useRef(0)
  const copyTimer = useRef(0)
  const freshTimer = useRef(0)
  const idleTimer = useRef(0)
  const cardsRef = useRef<GiftCard[]>([])
  const stageRef = useRef<HTMLDivElement>(null)

  cardsRef.current = cards

  /**
   * While a sheet, drawer or dialog is open it covers the page; the page behind
   * is inert so a screen reader (and the layout check) never walks text that is
   * hidden under an overlay.
   *
   * The shelf's category menu and options menu are not in this list: they are
   * popovers inside the stage, so an inert stage made them untappable — the
   * trigger opened a menu whose own options and scrim rejected every click.
   */
  const sheetOpen =
    importOpen ||
    scanOpen ||
    addOpen ||
    plannerOpen ||
    paletteOpen ||
    filtersOpen ||
    lockSetup !== null ||
    drawerId !== null ||
    editId !== null

  useEffect(() => {
    if (stageRef.current) stageRef.current.inert = sheetOpen
  }, [sheetOpen])

  // The OCR engine is several megabytes of wasm plus language data; warming it
  // while the app loads means the first gallery pick skips the cold start that
  // used to eat most of a minute before the first word was read.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200))
    const id = idle(() => prewarmOcr())
    return () => {
      if (typeof id === 'number' && window.cancelIdleCallback) window.cancelIdleCallback(id)
    }
  }, [])

  /**
   * A full-screen dialog replaces the page rather than floating over it, so the
   * page under it steps out of the way: nothing to read behind the sheet and
   * nothing for the layout check to report as covered.
   */
  const modalOpen =
    importOpen ||
    scanOpen ||
    addOpen ||
    plannerOpen ||
    paletteOpen ||
    lockSetup !== null ||
    drawerId !== null ||
    editId !== null

  const t = useMemo(() => createT(settings.language), [settings.language])
  const totals = useMemo(() => computeTotals(cards), [cards])
  const [recent,setRecent]=useState<string[]>([])
  useEffect(()=>{
    if (locked || settings.privacyMode || !cards.length) setRecent(prev=>prev.length?[]:prev)
    else if(drawerId) setRecent(prev=>prev[0]===drawerId?prev:[drawerId,...prev.filter(id=>id!==drawerId)].slice(0,4))
  },[drawerId,locked,settings.privacyMode,cards.length])
  useEffect(()=>{
    if(!window.CrateWidget || loading)return
    const share=settings.widget===true && !settings.privacyMode && !lockConfig && !locked
    const due=cards.filter(c=>c.status==='active'&&c.value>0&&daysUntil(c.expiry)>=0&&daysUntil(c.expiry)<7)
    window.CrateWidget.refresh(share?money(totals.outstanding):'',share?due.length:0)
  },[settings,loading,locked,lockConfig,cards,totals])
  const existingCodes = useMemo(() => new Set(cards.map((card) => normalizeCode(card.code))), [cards])

  const toast = useCallback(
    (
      title: string,
      tone: Toast['tone'] = 'ok',
      detail?: string,
      undo?: () => void,
      action?: Toast['action'],
    ) => {
      if (tone === 'error') sound('error')
      const id = ++toastSeq.current
      setToasts((list) => [...list.slice(-2), { id, title, detail, tone, undo, action }])
      window.setTimeout(
        () => setToasts((list) => list.filter((entry) => entry.id !== id)),
        undo ? 5200 : action ? 6000 : 3600,
      )
    },
    [],
  )

  /* ---------------------------------------------------------------- boot */

  useEffect(() => {
    let alive = true
    async function boot() {
      const stored = readSettings()
      if (!alive) return
      setSettings(stored)
      setCurrency(stored.currency)
      applyTheme(stored.theme)
      setSenses({ haptics: stored.haptics, sound: stored.sounds })

      const { page: startPage, view: startView } = parseHash()
      setView(startView)
      setPage(startPage)
      if (!stored.unboxed) setUnboxOpen(true)

      try {
        const config = await readLock()
        if (!alive) return
        if (config) {
          setLockConfig(config)
          setLocked(true)
          setLoading(false)
          allowSave.current = true
          return
        }
        const saved = await readCards()
        if (!alive) return
        // Reading an existing vault must never rewrite the user's data on launch.
        savedList.current = saved.map(normalizeCard)
        setCards(savedList.current)
        allowSave.current = true
      } catch (error) {
        if (alive) setBootError(error instanceof Error ? error.message : 'The vault could not be read.')
      } finally {
        if (alive) {
          setLoading(false)
        }
      }
    }
    void boot()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const onHash = () => {
      const { page: nextPage, view: nextView } = parseHash()
      if (nextPage === 'shelf') setView(nextView)
      setPage(nextPage)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  /* ---------------------------------------------------------------- persistence */

  // Serialize asynchronous saves so an older snapshot cannot finish last.
  const writes = useRef(Promise.resolve(true))
  const persistCards = useCallback((list: GiftCard[]) => {
    if (!allowSave.current || locked) return Promise.resolve(false)
    const key = keyRef.current
    writes.current = writes.current.then(async () => {
      try {
        if(lockConfig && lockConfig.encrypted!==false && !key)throw new Error('Locked')
        if (lockConfig && key) {
          await writeSealed(await sealJson(list, key))
          await writeCards([])
        } else {
          await writeCards(list)
        }
        return true
      } catch {
        toast('Could not save to this device', 'error', 'Storage may be full.')
        return false
      }
    })
    return writes.current
  }, [lockConfig, locked, toast])

  const savedList = useRef(cards)
  useEffect(() => {
    if (!allowSave.current || locked || savedList.current === cards) return
    savedList.current = cards
    void persistCards(cards)
  }, [cards, locked, persistCards])

  useEffect(() => {
    const flush = () => {
      if (!allowSave.current || locked) return
      void persistCards(cardsRef.current)
    }
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        flush()
        closeAllReveals()
      }
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [locked, persistCards])

  useEffect(() => {
    if (!allowSave.current) return
    writeSettings(settings)
    applyTheme(settings.theme)
    applyFeel(settings.accent, settings.reduceMotion)
    setCurrency(settings.currency)
    setSenses({ haptics: settings.haptics, sound: settings.sounds })
    document.documentElement.lang = settings.language
  }, [settings, loading])

  useEffect(() => {
    if (loading || locked) return
    if(!allowSave.current)return
    const check=()=>{
      if(document.hidden && !window.CrateAlerts)return
      setNotifGranted(allowed())
      void fireReminders(cards.filter(card=>!isSample(card)),lockConfig?{...settings,privacyMode:true}:settings).catch(()=>0)
    }
    check()
    const timer=window.CrateAlerts?undefined:window.setInterval(check,60000)
    window.addEventListener('crate-resume',check)
    document.addEventListener('visibilitychange',check)
    return ()=>{window.removeEventListener('crate-resume',check);window.clearInterval(timer);document.removeEventListener('visibilitychange',check)}
  }, [cards, settings, loading, locked,lockConfig])

  /* ---------------------------------------------------------------- lock lifecycle */

  const lockNow = useCallback(() => {
    if (!lockConfig) return
    setLocked(true)
    feedback('lock')
  }, [lockConfig])

  useEffect(() => {
    if (!lockConfig || locked) return
    const reset = () => {
      window.clearTimeout(idleTimer.current)
      idleTimer.current = window.setTimeout(
        () => {
          setLocked(true)
          feedback('lock')
        },
        Math.max(1, lockConfig.autoLockMinutes) * 60_000,
      )
    }
    reset()
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }))
    return () => {
      window.clearTimeout(idleTimer.current)
      events.forEach((event) => window.removeEventListener(event, reset))
    }
  }, [lockConfig, locked])

  useEffect(() => {
    const onVisibility = () => setBlurred(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  /* ---------------------------------------------------------------- keyboard */

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT'
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
        return
      }
      if (event.key === '/' && !typing) {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Filled in below, once the shelf's own transition exists. */
  const closeFolderOnEscape = useRef<() => void>(() => {})

  /* Escape leaves the topmost overlay. Sheets and dialogs hold the page behind
     them inert, so without this the keyboard had no way out but a mouse click.
     An open merchant folder counts as one layer: Escape closes it exactly like
     the folder's own Close, putting the code and PIN back behind the zip. */
  useEffect(() => {
    if (!paletteOpen && drawerId === null && !addOpen && !importOpen && !scanOpen && folderKey === null)
      return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (paletteOpen) setPaletteOpen(false)
      else if (drawerId !== null) setDrawerId(null)
      else if (addOpen) setAddOpen(false)
      else if (importOpen) setImportOpen(false)
      else if (scanOpen) closeScanner()
      else closeFolderOnEscape.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, drawerId, addOpen, importOpen, scanOpen, folderKey])

  /* ---------------------------------------------------------------- navigation */

  // Restore each tab before paint. Deep links with an explicit filter start at the top.
  const tabPositions = useRef<Partial<Record<Page, number>>>({})
  const pendingScroll = useRef<number | null>(null)
  const currentTab = useRef(page)
  useLayoutEffect(() => {
    currentTab.current = page
    if (pendingScroll.current !== null) {
      writeScrollTop(pendingScroll.current)
      pendingScroll.current = null
    }
  }, [page])

  useLayoutEffect(()=>{
    const dock=document.querySelector('.dock')
    const scroller=document.getElementById('main')
    if(!dock||!scroller)return
    let last=scroller.scrollTop, hidden=false
    dock.classList.remove('is-away')
    const track=()=>{
      const y=Math.max(0,scroller.scrollTop)
      if(y>48 && Math.abs(y-last)<16)return
      const next=y>70 && y>last
      last=y
      if(next===hidden)return
      hidden=next
      dock.classList.toggle('is-away',hidden)
    }
    scroller.addEventListener('scroll',track,{passive:true})
    return ()=>scroller.removeEventListener('scroll',track)
  },[page])
  const go = useCallback((next: Page, nextView?: View, nextQuery?: string, tab = false) => {
    const old = currentTab.current
    if (tab && old === next) {
      closeAllReveals()
      if (readScrollTop() > 1) {
        feedback('tick')
        const scroller = scrollBox() ?? window
        scroller.scrollTo({top:0,left:0,behavior:document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
      }
      return
    }
    if (old !== next) {
      tabPositions.current[old] = readScrollTop()
      pendingScroll.current = tab ? tabPositions.current[next] ?? 0 : 0
    }
    closeAllReveals()
    setCatOpen(false)
    setMenuOpen(false)
    if (next === 'shelf' && nextView !== undefined) {setView(nextView); setFolderKey(null); setCategory('all')}
    setPage(next)
    if (nextQuery !== undefined) setQuery(nextQuery)
    const hash = next === 'shelf' && nextView && nextView !== 'all' ? `#/shelf?view=${nextView}` : `#/${next}`
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash)
    if (old === next) writeScrollTop(0)
  }, [])

  useEffect(()=>{
    if(loading||locked||sheetOpen||unboxOpen)return
    const open=()=>{
      if(!window.CardCrateUpdates?.takeOpen?.())return
      sessionStorage.setItem('cc.update.open','1')
      go('settings')
      window.setTimeout(()=>window.dispatchEvent(new Event('crate-update-review')),350)
    }
    open()
    window.addEventListener('crate-update-open',open)
    return ()=>window.removeEventListener('crate-update-open',open)
  },[go,loading,locked,sheetOpen,unboxOpen])

  /**
   * `mode` decides what the dialog opens on: the method chooser for a generic
   * "Import", or straight into one named method (paste, scan) for a shortcut
   * that already says what it does.
   */
  const openImport = useCallback((drafts?: Draft[], mode: 'choose' | 'paste' = 'choose') => {
    setImportDrafts(drafts)
    setImportPaste(drafts === undefined && mode === 'paste')
    setImportOpen(true)
  }, [])

  useEffect(() => {
    if (batchPulse === 0) return
    const id = window.setTimeout(() => setBatchPulse(0), 9000)
    return () => window.clearTimeout(id)
  }, [batchPulse])

  /* The face is a view of the wallet: it recomputes on every card change, on
     resume and when the local date rolls over, never on a decorative timer.
     While the vault is still loading it keeps the neutral face, so the crate is
     never drawn empty over a wallet that merely has not been read yet. */
  useEffect(() => {
    if (loading) return
    mascot.setBase(walletBase(cards))
  }, [cards, loading])

  useEffect(() => {
    let day = new Date().toDateString()
    const sync = () => {
      const today=new Date().toDateString()
      if(day!==today && allowSave.current){day=today;setCards(list=>list.slice())}
      mascot.setBase(walletBase(cardsRef.current))
    }
    const onVisible = () => {
      if (!document.hidden) sync()
    }
    document.addEventListener('visibilitychange', onVisible)
    let timer = 0
    const armMidnight = () => {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = window.setTimeout(() => {
        sync()
        armMidnight()
      }, next.getTime() - now.getTime() + 1000)
    }
    armMidnight()
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearTimeout(timer)
    }
  }, [])

  const saveImport = useCallback(
    async (fresh: GiftCard[], record: ImportRecord, pending: Draft[]) => {
      const list = [...fresh, ...cardsRef.current]
      if(!await persistCards(list)){
        mascotEvent({type:'failed'})
        return false
      }
      savedList.current=list
      setCards(list)
      mascotEvent(pending.length?{type:'uncertain'}:{type:'saved',count:fresh.length})
      const nextPending: PendingImport | null =
        pending.length > 0 ? { at: new Date().toISOString(), label: record.label, rows: pending } : null
      try{
        pushHistory(record)
        writePending(nextPending)
        if(keyRef.current)await writeMeta('import-log',await sealJson(importState(),keyRef.current))
      }catch{toast('Saved, but import history is unavailable','error')}
      setPendingImport(nextPending)
      setBatchPulse(fresh.length)
      toast(
        `${fresh.length} cards saved`,
        'celebrate',
        pending.length > 0 ? `${pending.length} left to review` : 'All rows landed cleanly',
      )
      void notifySaved(fresh.length, settingsRef.current, list.length)
      return true
    },
    [persistCards, toast, lockConfig],
  )

  const undoImport = useCallback(
    (record: ImportRecord) => {
      const plan = planUndo(record, cards)
      if (plan.remove.length === 0) {
        toast('Nothing to undo', 'error', 'Those cards were edited or spent since the import.')
        return
      }
      const remove = new Set(plan.remove)
      setCards((list) => list.filter((card) => !remove.has(card.id)))
      markUndone(record.id, plan.remove.length)
      if(keyRef.current)void sealJson(importState(),keyRef.current).then(blob=>writeMeta('import-log',blob)).catch(()=>toast('Undo history unavailable','error'))
      mascotEvent({ type: 'undo' })
      toast(
        `${plan.remove.length} cards removed`,
        'ok',
        plan.keep.length > 0 ? `${plan.keep.length} kept: ${plan.keep[0].reason}` : 'That import is fully undone',
      )
    },
    [cards, toast],
  )

  /* ---------------------------------------------------------------- card actions */

  const addCards = useCallback(
    (incoming: GiftCard[], detail?: string) => {
      const list = cardsRef.current
      const seen = new Set(list.map(card => normalizeCode(card.code)))
      const fresh = incoming.map(normalizeCard).filter(card => {
        const code = normalizeCode(card.code)
        if (!code || seen.has(code)) return false
        seen.add(code)
        return true
      })
      if (fresh.length === 0) {
        mascotEvent({ type: 'duplicate' })
        toast('Already in the crate', 'error', 'Every scanned code was a duplicate.')
        return
      }
      const next = [...fresh, ...list]
      setCards(next)
      setFreshId(fresh[0].id)
      window.clearTimeout(freshTimer.current)
      freshTimer.current = window.setTimeout(() => setFreshId(null), 2600)
      feedback('success')
      savedList.current = next
      void persistCards(next).then((ok) => {
        mascotEvent(ok ? { type: 'saved', count: fresh.length } : { type: 'failed' })
        if(!ok)return
        const worth = fresh.reduce((sum, card) => sum + card.value, 0)
        toast(
        fresh.length === 1 ? `${fresh[0].brand} added` : `${fresh.length} cards added`,
        'ok',
        detail ?? (fresh.length === 1 ? money(fresh[0].value) : `${money(worth)} in the crate`),
      )
      void notifySaved(fresh.length, settingsRef.current, list.length + fresh.length)
      })
    },
    [persistCards, toast],
  )

  const saveEdit = useCallback(
    (next: GiftCard) => {
      setCards((list) => list.map((card) => (card.id === next.id ? normalizeCard(next) : card)))
      setEditId(null)
      feedback('success')
      mascotEvent({ type: 'saved', count: 1 })
      toast('Changes saved')
    },
    [toast],
  )

  const archiveCard = useCallback(
    (card: GiftCard) => {
      const archived = card.status !== 'archived'
      setCards((list) =>
        list.map((entry) =>
          entry.id === card.id
            ? { ...entry, status: archived ? 'archived' : 'active', archivedAt: archived ? isoToday() : '' }
            : entry,
        ),
      )
      setDrawerId(null)
      feedback('tap')
      toast(
        archived ? `${card.brand} archived` : `${card.brand} restored`,
        'ok',
        archived ? 'Find it under Archived' : undefined,
      )
    },
    [toast],
  )

  const togglePin = useCallback(
    (card: GiftCard) => {
      const pinned = !card.pinned
      setCards((list) => list.map((entry) => (entry.id === card.id ? { ...entry, pinned } : entry)))
      feedback('snap')
      toast(
        pinned ? `${card.brand} pinned` : `${card.brand} unpinned`,
        'ok',
        pinned ? 'Kept at the top of every shelf order' : undefined,
      )
    },
    [toast],
  )

  const deleteCard = useCallback(
    (card: GiftCard) => {
      setCards((list) => list.filter((entry) => entry.id !== card.id))
      setDrawerId(null)
      setEditId(null)
      feedback('tick')
      toast(`${card.brand} deleted`, 'ok', 'Gone from this device', () => {
        setCards((list) => (list.some((entry) => entry.id === card.id) ? list : [card, ...list]))
        toast(`${card.brand} restored`)
      })
    },
    [toast],
  )

  const logSpend = useCallback(
    (cardId: string, amount: number, note: string, date: string) => {
      const current = cardsRef.current.find(entry => entry.id === cardId)
      if (!current || amount <= 0 || amount > current.value) return
      const closed = amount === current.value
      setCards((list) =>
        list.map((card) => {
          if (card.id !== cardId) return card
          const spend = makeSpend(amount, note, date)
          const value = Math.max(0, card.value - amount)
          return {
            ...card,
            value,
            spends: [...(card.spends ?? []), spend],
            status: value === 0 ? 'used' : card.status,
          }
        }),
      )
      feedback('success')
      mascotEvent(closed ? { type: 'used' } : { type: 'saved', count: 1 })
      if (closed) toast('Balance cleared — card marked used', 'celebrate', `${money(amount)} logged`)
      else toast(`${money(amount)} logged`, 'ok', note || 'Balance updated')
    },
    [toast],
  )

  const undoSpendEntry = useCallback(
    (cardId: string, spendId: string) => {
      const restored = cardsRef.current.find(card => card.id === cardId)?.spends?.find(entry => entry.id === spendId)?.amount
      setCards((list) =>
        list.map((card) => {
          if (card.id !== cardId) return card
          const entry = (card.spends ?? []).find((spend) => spend.id === spendId)
          if (!entry) return card
          return undoSpend(card, spendId)
        }),
      )
      if (!restored) return
      feedback('success')
      toast(`${money(restored)} put back`, 'ok', 'Spend undone')
    },
    [toast],
  )

  const markUsed = useCallback(
    (card: GiftCard) => {
      const snapshot = card
      // A full claim records what was left as one spend, exactly once, so the
      // money shows up in Insights as spent instead of vanishing.
      const claimed = claimFull(card)
      const { next, allUsed } = nextVoucher(cardsRef.current, card)
      setCards((list) => list.map((entry) => (entry.id === card.id ? claimed : entry)))
      setStampedId(card.id)
      window.setTimeout(() => setStampedId(null), 2600)
      setDrawerId(null)
      feedback('success')
      mascotEvent({ type: 'used' })

      const left_ = next && next.expiry ? daysUntil(next.expiry) : 0
      const nextDue = !next
        ? ''
        : !next.expiry
          ? ''
          : left_ === 0
            ? t('card.expiresToday')
            : left_ === 1
              ? `1 ${t('card.dayLeft')}`
              : `${left_} ${t('card.daysLeft')}`
      const offer = next
        ? `${t('next.next')} ${next.brand} ${t('next.voucher')} · ${money(next.value)}${nextDue ? ` · ${nextDue}` : ''}`
        : allUsed
          ? `${t('next.all')} ${card.brand} ${t('next.vouchers')}`
          : `${t('next.none')} ${card.brand}`

      toast(
        `${card.brand} ${t('next.marked')}`,
        next ? 'celebrate' : 'ok',
        card.value > 0 ? `${money(card.value)} recorded as spent · ${offer}` : offer,
        () => {
          setCards((list) => list.map((entry) => (entry.id === snapshot.id ? snapshot : entry)))
          setStampedId(null)
          feedback('success')
          mascotEvent({ type: 'undo' })
          toast(t('next.undone'), 'ok', `${card.brand} · ${money(snapshot.value)} back`)
        },
        next ? { label: t('next.open'), run: () => setDrawerId(next.id) } : undefined,
      )
    },
    [feedback, t, toast],
  )

  const closeUnknown = useCallback(
    (card: GiftCard) => {
      const snapshot = card
      setCards((list) => list.map((entry) => (entry.id === card.id ? closeUnknownCard(entry) : entry)))
      setDrawerId(null)
      toast(
        `${card.brand} closed`,
        'ok',
        'No spend recorded — the redeemed amount stays unknown.',
        () => {
          setCards((list) => list.map((entry) => (entry.id === snapshot.id ? snapshot : entry)))
          toast('Reopened', 'ok', `${card.brand} · ${money(snapshot.value)} available again`)
        },
      )
    },
    [toast],
  )

  const giveAway = useCallback(
    (card: GiftCard, recipient: string) => {
      setCards((list) =>
        list.map((entry) =>
          entry.id === card.id
            ? {
                ...entry,
                givenTo: recipient,
                status: 'used',
                note: `${entry.note}${entry.note ? ' · ' : ''}given to ${recipient}`.trim(),
              }
            : entry,
        ),
      )
      feedback('success')
      toast(`Gift forwarded to ${recipient}`, 'celebrate', 'Marked as given away')
    },
    [toast],
  )

  const copyCard = useCallback(
    async (card: GiftCard) => {
      const text = card.code
      if (!await copyText(text)) {
        feedback('error')
        toast('Could not copy code', 'error', 'Check clipboard access and try again.')
        setCopiedId(null)
        return false
      }
      setCopiedId(card.id)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopiedId(null), 1900)
      feedback('copy')
      toast('Code copied', 'ok', card.brand)
      return true
    },
    [toast],
  )

  const copyPin = useCallback(
    async (card: GiftCard) => {
      if (!card.pin) return false
      if (!await copyText(card.pin)) {
        feedback('error')
        toast('Could not copy PIN', 'error', 'Check clipboard access and try again.')
        setCopiedId(null)
        return false
      }
      feedback('copy')
      toast('PIN copied', 'ok', `${card.brand} · PIN only`)
      return true
    },
    [toast],
  )

  /* ---------------------------------------------------------------- lock actions */

  async function unlock(pin: string): Promise<string | null> {
    if (!lockConfig) return null
    await writes.current
    const result = await unlockWithPin(pin, lockConfig)
    if (!result.ok) return result.reason
    keyRef.current = result.key
    const blob = result.key ? await readSealed() : null
    if (result.key && !blob) return 'The saved vault could not be read. Please retry.'
    if (blob && result.key) {
      try {
        const opened = await openJson<GiftCard[]>(blob, result.key)
        try{
          const log=await readMeta<string>('import-log')
          const state=log?await openJson<ReturnType<typeof importState>>(log,result.key):importState()
          if(!log)await writeMeta('import-log',await sealJson(state,result.key))
          protectImports(state)
          setPendingImport(state.pending)
        }catch{toast('Could not load import history','error')}
        setCards(opened.map(normalizeCard))
      } catch {
        return 'The vault could not be opened with that PIN.'
      }
    } else {
      const plain = await readCards()
      setCards(plain.map(normalizeCard))
    }
    setLocked(false)
    feedback('unlock')
    return null
  }

  async function biometric() {
    if (!lockConfig) return
    const ok = await biometricUnlock(lockConfig)
    if (!ok) {
      toast('Fingerprint did not match', 'error', 'Use the PIN instead.')
      return
    }
    if (!keyRef.current) {
      if (lockConfig.encrypted !== false) {
        toast('PIN needed once after a restart', 'error', 'The vault key is not in memory yet.')
        return
      }
      const plain = await readCards()
      setCards(plain.map(normalizeCard))
      setLocked(false)
      feedback('unlock')
      return
    }
    await writes.current
    const blob = await readSealed()
    if (!blob) throw new Error('Vault unavailable')
    if (blob) {
      const opened = await openJson<GiftCard[]>(blob, keyRef.current)
      setCards(opened.map(normalizeCard))
    }
    setLocked(false)
    feedback('unlock')
  }

  async function saveLock(pin: string, minutes: number, biometrics: boolean): Promise<string | null> {
    try {
      await writes.current
      const { config, key } = await createLock(pin, minutes)
      const list=cardsRef.current
      const state=importState()
      const sealed=key?await sealJson(list,key):null
      const log=key?await sealJson(state,key):null
      let next = config
      if (biometrics) {
        const enrolled = await enrolBiometric(config)
        if (enrolled) next = enrolled
      }
      await commitLock(next,list,sealed,log)
      keyRef.current=key
      if(key){
        protectImports(state)
        try{if(localStorage.getItem('card-crate.migrated.v2'))localStorage.removeItem('card-crate.cards.v1')}catch{/* already sealed */}
      }
      setLockConfig(next)
      setLockSetup(null)
      toast(
        'Lock is on',
        'ok',
        key ? (biometrics ? 'PIN, fingerprint, AES-GCM' : 'AES-GCM sealed vault') : 'PIN gate — encryption needs https',
      )
      return null
    } catch (error) {
      console.error('lock setup failed', error)
      return 'This browser refused to create the key.'
    }
  }

  async function changeLockMinutes(minutes: number) {
    const next = await setAutoLockMinutes(minutes)
    if (next) setLockConfig(next)
    toast(`Lock after ${minutes} min`, 'ok')
  }

  async function turnOffLock() {
    if (!window.confirm('Remove the lock? Codes will be stored readable on this device again.')) return
    await writes.current
    try{await commitLock(null,cardsRef.current,null,null)}
    catch{toast('Could not remove lock','error');return}
    try{releaseImports()}catch{toast('Import history unavailable','error')}
    keyRef.current = null
    setLockConfig(null)
    toast('Lock removed')
  }

  async function resetVault() {
    if (!window.confirm('Reset the vault? Every card and setting is deleted — there is no recovery.')) return
    await writes.current
    window.CrateAlerts?.schedule('{}',0,0)
    await clearEverything()
    forgetImports()
    setPendingImport(null)
    keyRef.current = null
    setLockConfig(null)
    setCards([])
    setLocked(false)
    setSettings({ ...DEFAULT_SETTINGS })
    toast('Vault reset')
  }

  /* ---------------------------------------------------------------- data actions */

  const samples=useMemo(()=>seedCards(),[])
  const isSample=useCallback((card:GiftCard)=>samples.some(sample=>
    sample.id===card.id && sample.brand===card.brand && sample.code===normalizeCode(card.code)),[samples])
  const demoCount=cards.filter(isSample).length
  const removeDemo=useCallback(()=>{
    const count=cardsRef.current.filter(isSample).length
    if(!count||!window.confirm('Remove '+count+' demo vouchers? Your other vouchers will stay in the vault.'))return
    setCards(list=>list.filter(card=>!isSample(card)))
    setSettings(current=>({...current,demoLoaded:false}))
    toast('Demo vouchers removed','ok')
  },[isSample,toast])
  const loadDemo=useCallback(()=>{
    const current=cardsRef.current
    const known=new Set(current.map(card=>normalizeCode(card.code)))
    const ids=new Set(current.map(card=>card.id))
    const fresh=seedCards().filter(card=>!ids.has(card.id)&&!known.has(card.code))
    if(!fresh.length){toast('Demo cards are already in the vault','ok');return}
    if(!window.confirm('Add '+fresh.length+' sample vouchers? They count toward your displayed balance. Remove them anytime in Settings.'))return
    setSettings(previous=>({...previous,demoLoaded:true,onboarded:true}))
    setIntroOpen(false)
    go('home')
    setCards(list=>[...fresh,...list])
    feedback('success')
    toast('Demo vouchers added','ok','Remove them in Settings')
  },[go,toast])

  async function exportEncrypted() {
    const password = window.prompt('Choose a password for this backup file (at least 6 characters):')
    if (!password) return
    if (password.length < 6) {
      toast('Password too short', 'error', 'Use at least six characters.')
      return
    }
    const body = await makeEncryptedBackup(cardsRef.current, password)
    if(!await downloadFile(`card-crate-locked-${isoToday()}.json`, body, 'application/json'))return toast('Export cancelled or failed','error')
    toast(window.CrateExport?'Encrypted backup saved':'Encrypted download started', 'ok', 'Needs the password to restore')
  }

  async function exportBackup() {
    if(!await downloadFile(`card-crate-${isoToday()}.json`, makeBackup(cardsRef.current), 'application/json'))return toast('Export cancelled or failed','error')
    toast(window.CrateExport?'Backup saved':'Backup download started', 'ok', `${cardsRef.current.length} cards`)
  }

  async function exportCsv() {
    if(!await downloadFile(`card-crate-${isoToday()}.csv`, cardsToCsv(cardsRef.current), 'text/csv'))return toast('Export cancelled or failed','error')
    toast('Spreadsheet saved')
  }

  async function exportText() {
    if(!await downloadFile(`card-crate-codes-${isoToday()}.txt`, cardsToText(cardsRef.current), 'text/plain'))return toast('Export cancelled or failed','error')
    toast('Codes file saved')
  }

  async function restoreFile(file: File) {
    try {
      const text = await file.text()
      let imported: GiftCard[]
      if (looksEncrypted(text)) {
        const password = window.prompt('Password for this backup:')
        if (!password) return
        imported = await parseEncryptedBackup(text, password)
      } else {
        imported = parseBackup(text)
      }
      const current = cardsRef.current
      const restored = imported.map(normalizeCard)
      const merged=mergeBackup(current,restored)
      const count=merged.length-current.length
      if(!count)return toast('No new vouchers','ok','Current balances and PINs were kept')
      if(!await persistCards(merged))return
      savedList.current=merged
      setCards(merged)
      toast(`Restored ${count} cards`, 'celebrate', 'Existing cards kept')
    } catch (error) {
      toast('Could not restore that file', 'error', error instanceof Error ? error.message : 'Unreadable backup')
    }
  }

  function importCsvFile(file: File) {
    void file.text().then((text) => {
      const rows = parseCsv(text)
      if (rows.length === 0) {
        toast('That file looked empty', 'error')
        return
      }
      setCsv({ rows, name: file.name })
    })
  }

  async function clearData() {
    if (!window.confirm('Delete every card, setting and the sealed vault on this device?')) return
    await writes.current
    window.CrateAlerts?.schedule('{}',0,0)
    await clearEverything()
    forgetImports()
    setPendingImport(null)
    keyRef.current = null
    setLockConfig(null)
    setLocked(false)
    setCards([])
    setSettings({ ...DEFAULT_SETTINGS, onboarded: true })
    toast('Everything cleared')
  }

  async function enableNotifications() {
    const ok = await askNotificationPermission()
    setNotifGranted(ok)
    setSettings((current) => ({ ...current, notifications: ok }))
    if (ok) {
      toast('Reminders are on', 'ok', window.CrateAlerts?'Scheduled locally on this phone':'Checked while the app is open')
    } else {
      toast('Notifications stay off', 'error', 'Allow Card Crate notifications in device or browser settings.')
    }
  }

  async function testNotification() {
    const ok = await sendTestNotification()
    setNotifGranted(allowed())
    toast(
      ok ? 'Test sent' : 'Notifications are blocked',
      ok ? 'ok' : 'error',
      ok ? 'Check the notification shade' : 'Allow notifications in device or browser settings first.',
    )
  }

  useEffect(() => {
    setNotifGranted(allowed())
  }, [])

  /* ---------------------------------------------------------------- shelf */

  const parsedQuery = useMemo(() => parseQuery(query), [query])

  const shelfCards = useMemo(() => {
    let list = cards.filter((card) => matchesView(card, view))
    if (category !== 'all') list = list.filter((card) => card.category === category)
    if (typeFilter !== 'all') list = list.filter((card) => (card.itemType ?? 'giftcard') === typeFilter)
    if (!isEmptyQuery(parsedQuery)) {
      list = list.filter((card) => cardMatches(card, parsedQuery))
    }
    const sorted = [...list]
    /* A counter order by default: usable cards first, then by date. The Filters
       sheet can put newest, biggest or brand A–Z first instead. */
    const rank = (card: GiftCard) => {
      if (card.status === 'archived') return 3
      if (card.status === 'used') return 2
      return daysUntil(card.expiry) < 0 || card.value <= 0 ? 1 : 0
    }
    const added = (card: GiftCard) => Date.parse(card.addedAt) || 0
    sorted.sort((a, b) => {
      const byStatus = rank(a) - rank(b)
      if (sort === 'value') return byStatus || b.value - a.value
      if (sort === 'brand') return byStatus || a.brand.localeCompare(b.brand)
      if (sort === 'recent') return byStatus || added(b) - added(a)
      return byStatus || daysUntil(a.expiry) - daysUntil(b.expiry)
    })
    return pinnedFirst(sorted)
  }, [cards, view, category, typeFilter, parsedQuery, sort])

  const selectedCard = useMemo(
    () => (selectedId ? (shelfCards.find((card) => card.id === selectedId) ?? null) : null),
    [shelfCards, selectedId],
  )

  /* The shelf is merchant folders; the Filters sheet narrows them by category
     and status, and picks their order. Opening a folder keeps its vouchers. */
  const allFolders = useMemo(() => brandFolders(cards), [cards])
  const folders = useMemo(() => {
    let list = view === 'all' ? allFolders : brandFolders(cards.filter(c => matchesView(c, view)))
    if (category !== 'all') list = list.filter((folder) => folderCategory(folder) === category)
    if (sort === 'brand') return [...list].sort((a, b) => a.brand.localeCompare(b.brand))
    if (sort === 'recent') {
      const last = (folder: BrandFolder) =>
        folder.cards.reduce((newest, card) => Math.max(newest, Date.parse(card.addedAt) || 0), 0)
      return [...list].sort((a, b) => last(b) - last(a))
    }
    return sortFolders(list, sort === 'value' ? 'balance' : 'expiry')
  }, [cards, category, view, sort, allFolders])
  /** Categories that hold vouchers right now, in the fixed order. */
  const bands = useMemo(() => categoryBands(allFolders), [allFolders])
  /* Counts for the category menu: search and status narrow them, the category
     being viewed never does. */
  const catCounts = useMemo(
    () =>
      bandCardCounts(brandFolders(cards), (card) => {
        if (!matchesView(card, view)) return false
        if (typeFilter !== 'all' && (card.itemType ?? 'giftcard') !== typeFilter) return false
        return isEmptyQuery(parsedQuery) || cardMatches(card, parsedQuery)
      }),
    [cards, view, typeFilter, parsedQuery],
  )
  /** The category's own label even while it is empty, so heading and result agree. */
  const selectedBandMeta =
    category === 'all' ? null : BAND_META.find((meta) => meta.key === category) ?? null
  /* The badge counts what only the sheet can change. The category has its own
     dropdown and its own heading, so counting it again read "Filters 1" for
     someone who never opened Filters. */
  const sheetFilters = (view !== 'all' ? 1 : 0) + (sort !== 'expiry' ? 1 : 0)
  const activeFilters = (category !== 'all' ? 1 : 0) + sheetFilters
  const showStacks = folderKey !== null || (typeFilter === 'all' && !query.trim())

  useEffect(() => {
    if (drawerId === null && scrollMemory.current > 0) {
      const top = scrollMemory.current
      window.requestAnimationFrame(() => writeScrollTop(top))
    }
  }, [drawerId])

  /* Entering a folder starts at its top; leaving one lands where you left it.
     Both run after React has swapped the view, so the target page is already
     the height the scroll position needs. */
  useEffect(() => {
    const top = folderKey !== null ? 0 : pendingFolderScroll.current
    if (folderKey === null) pendingFolderScroll.current = null
    if (top === null) return
    /* One frame later: the browser's own scroll anchoring settles after the
       view swaps, and it would otherwise drag the page back down. */
    writeScrollTop(top)
  }, [folderKey])

  /* ----------------------------------------------------------- shelf nav */
  /* Every way into the shelf — category chips, Filters sheet, empty state,
     Home shortcuts, Android Back — goes through one transition, so a band tap
     can never leave another band's merchant folder (and its open zipper)
     underneath. Closing the folder unmounts the tickets, which is what puts the
     code and PIN back behind the zip. */
  const shelfRef = useRef<ShelfNav>({ band: category, folder: folderKey })
  shelfRef.current = { band: category, folder: folderKey }
  const pageRef = useRef(page)
  pageRef.current = page

  const applyShelfNav = useCallback((action: ShelfNavAction): ShelfNav => {
    closeAllReveals()
    const next = shelfNav(shelfRef.current, action)
    shelfRef.current = next
    setCategory(next.band)
    setFolderKey(next.folder)
    return next
  }, [])

  closeFolderOnEscape.current = () => {
    pendingFolderScroll.current = scrollMemory.current
    applyShelfNav({ type: 'closeFolder' })
  }

  const selectBand = useCallback(
    (key: Category | 'all') => {
      const was = shelfRef.current
      if (was.band === key && was.folder === null) return
      feedback('filter')
      scrollMemory.current = readScrollTop()
      pendingFolderScroll.current = null
      applyShelfNav({ type: 'band', key })
      window.history.pushState({ shelf: shelfDepth(shelfRef.current) }, '')
      window.requestAnimationFrame(() => writeScrollTop(0))
    },
    [applyShelfNav],
  )

  const clearShelfFilters = useCallback(() => {
    setView('all')
    setSort('expiry')
    setQuery('')
    setLimit(SHELF_PAGE)
    selectBand('all')
  }, [selectBand])

  const openShelfFolder = useCallback(
    (key: string) => {
      if (shelfRef.current.folder === key) return
      feedback('folder')
      scrollMemory.current = readScrollTop()
      applyShelfNav({ type: 'folder', key })
      window.history.pushState({ shelf: shelfDepth(shelfRef.current) }, '')
    },
    [applyShelfNav],
  )

  /* Back undoes the shelf's own steps before it leaves the page. */
  useEffect(() => {
    function onPop() {
      if (pageRef.current !== 'shelf') return
      const was = shelfRef.current
      if (!was.folder && was.band === 'all') return
      applyShelfNav({ type: 'back' })
      window.requestAnimationFrame(() => writeScrollTop(0))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [applyShelfNav])

  const groups = useMemo(() => {
    const shown = pageOf(shelfCards, limit).shown
    if (group === 'none') return [{ key: 'all', label: '', cards: shown }]
    if (group === 'brand') {
      const map = new Map<string, GiftCard[]>()
      shown.forEach((card) => {
        const key = card.brand.trim() || 'Unsorted'
        map.set(key, [...(map.get(key) ?? []), card])
      })
      return [...map.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([key, list]) => ({ key, label: key, cards: list }))
    }
    if (group === 'store') {
      return groupByStore(shown).map((entry) => ({
        key: entry.store,
        label: entry.store,
        cards: expanded ? entry.cards : entry.cards.slice(0, STORE_PREVIEW),
      }))
    }
    if (group === 'category') {
      return CATEGORIES.map((entry) => ({
        key: entry,
        label: entry,
        cards: shown.filter((card) => card.category === entry),
      })).filter((entry) => entry.cards.length > 0)
    }
    return groupByDate(shown).map((entry) => ({ key: entry.key, label: entry.label, cards: entry.cards }))
  }, [shelfCards, group, limit, expanded])

  const drawerCard = drawerId ? cards.find((card) => card.id === drawerId) ?? null : null
  const editCard = editId ? cards.find((card) => card.id === editId) ?? null : null

  const paletteActions: PaletteAction[] = useMemo(
    () => [
      { id: 'scan', label: 'Scan a screenshot', hint: 'reader', run: () => setScanOpen(true) },
      { id: 'import', label: 'Import vouchers (TXT, CSV, screenshots)', hint: 'bulk', run: () => openImport() },
      { id: 'add', label: 'Add a card by hand', run: () => setAddOpen(true) },
      { id: 'plan', label: 'Open the spend planner', run: () => setPlannerOpen(true) },
      { id: 'insights', label: 'Go to insights', run: () => go('insights') },
      { id: 'settings', label: 'Settings', run: () => go('settings') },
      { id: 'backup', label: 'Save an encrypted backup', run: () => void exportEncrypted() },
      { id: 'codes', label: 'Download codes as .txt', run: exportText },
      {
        id: 'theme',
        label: settings.theme === 'dark' ? 'Switch to paper theme' : 'Switch to ink theme',
        run: () => setSettings((current) => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' })),
      },
      ...(lockConfig ? [{ id: 'lock', label: 'Lock the crate now', run: lockNow }] : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [go, settings.theme, lockConfig, lockNow],
  )

  const walletPage = useMemo(() => (
    <HomePage recent={recent}
              cards={cards}
              totals={totals}
              t={t}
              lang={settings.language}
              loading={loading}
              pendingReview={pendingImport ? pendingImport.rows.length : 0}
              batchPulse={batchPulse}
              onImport={() => openImport()}
              onPaste={() => openImport(undefined, 'paste')}
              onContinue={() => openImport(pendingImport?.rows)}
              onAdd={() => setAddOpen(true)}
              onScan={() => setScanOpen(true)}
              onOpenCard={setDrawerId}
              onCopy={copyCard}
              onCopyPin={(card) => void copyPin(card)}
              onSearchFilters={text=>{go('shelf','all',text);setFiltersOpen(true)}}
              onGoShelf={(nextView, nextQuery) => go('shelf', nextView ?? 'all', nextQuery ?? '')}
              onGoInsights={() => go('insights')}
              onLoadDemo={loadDemo}
              bands={bands}
              onGoBand={(key) => {
                go('shelf')
                setView('all')
                setQuery('')
                selectBand(key)
              }}
            />
  ), [recent,cards,totals,t,settings.language,loading,pendingImport,batchPulse,openImport,copyCard,copyPin,go,loadDemo,bands,selectBand])

  const merchantGrid = useMemo(() => (
    <BrandFolders
                  folders={folders}
                  openKey={folderKey}
                  onOpen={openShelfFolder}
                  onClose={() => {
                    pendingFolderScroll.current = scrollMemory.current
                    applyShelfNav({ type: 'closeFolder' })
                  }}
                  copiedId={copiedId}
                  freshId={freshId}
                  onCardOpen={(id) => {
                    scrollMemory.current = readScrollTop()
                    setDrawerId(id)
                  }}
                  onCardCopy={copyCard}
                  onCardCopyPin={copyPin}
                  emptyLabel={selectedBandMeta ? t(selectedBandMeta.labelKey) : null}
                  vaultEmpty={cards.length === 0}
                  backLabel={selectedBandMeta ? t(selectedBandMeta.labelKey) : null}
                  t={t}
                />
  ), [folders,folderKey,openShelfFolder,applyShelfNav,copiedId,freshId,copyCard,copyPin,selectedBandMeta,t,cards.length])

  if (bootError) {
    return <main className="crash" role="alert">
      <h1>The vault could not be opened</h1>
      <p>{bootError}</p>
      <p>Saving is paused to protect your existing cards.</p>
      <button className="btn btn--primary" onClick={() => location.reload()}>Retry</button>
    </main>
  }

  if (locked && lockConfig) {
    return (
      <LockScreen
        canBiometric={Boolean(lockConfig.biometricId)}
        onUnlock={pin => unlock(pin).catch(() => 'The vault could not be read. Please retry.')}
        onBiometric={() => biometric().catch(() => window.alert('The vault could not be read. Please retry.'))}
        onReset={() => void resetVault()}
      />
    )
  }

  return (
    <div className={`app ${blurred ? 'is-blurred' : ''}`} data-page={page}>
      <Cover enabled={!!settings.shakeCover && !introOpen && !unboxOpen}/>
      <aside className="rail" aria-label="Main navigation">
        <button type="button" className="rail__brand" onClick={() => go('home')}>
          <span className="rail__mark">
            <CrateMark size={26} labelled />
          </span>
          <span className="rail__brandText">
            <span className="rail__name">Card Crate</span>
            <span className="rail__tag">{t('app.tagline')}</span>
          </span>
        </button>

        <nav className="rail__nav">
          {[
            { key: 'home' as Page, label: t('nav.home'), icon: <HomeIcon size={18} /> },
            { key: 'shelf' as Page, label: t('nav.shelf'), icon: <VaultIcon size={18} /> },
            { key: 'insights' as Page, label: t('nav.insights'), icon: <ChartIcon size={18} /> },
            { key: 'settings' as Page, label: t('nav.settings'), icon: <SettingsIcon size={18} /> },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className={`rail__link ${page === item.key ? 'is-on' : ''}`}
              aria-current={page === item.key ? 'page' : undefined}
              aria-label={item.label}
              onClick={() => go(item.key, undefined, undefined, true)}
            >
              {item.icon}
              <span aria-hidden="true">{item.label}</span>
              {item.key === 'shelf' && (
                <span className="rail__count" aria-hidden="true">
                  {cards.filter((card) => card.status !== 'archived').length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="rail__actions">
          <button type="button" className="btn btn--primary btn--block" onClick={() => openImport()}>
            <UploadIcon size={16} /> Import vouchers
          </button>
          <button type="button" className="btn btn--block" onClick={() => setAddOpen(true)}>
            <PlusIcon size={16} /> Add one by hand
          </button>
          <button type="button" className="btn btn--block" onClick={() => setPaletteOpen(true)}>
            <CommandIcon size={16} /> Commands <kbd>⌘K</kbd>
          </button>
        </div>

        <div className="rail__foot">
          <p className="rail__privacy">{t('privacy')}</p>
          {lockConfig ? (
            <button type="button" className="link" onClick={lockNow}>
              <LockIcon size={13} /> Lock now
            </button>
          ) : (
            <button type="button" className="link" onClick={() => setLockSetup('new')}>
              <LockIcon size={13} /> Set a PIN
            </button>
          )}
          {/* The phone topbar is hidden on desktop, so the rail carries the theme toggle. */}
          <button
            type="button"
            className="link"
            aria-label={settings.theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')}
            onClick={() =>
              setSettings((current) => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' }))
            }
          >
            {settings.theme === 'dark' ? <SunIconInline /> : <MoonIconInline />}
            {settings.theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')}
          </button>
        </div>
      </aside>

      <div className="stage" ref={stageRef} aria-hidden={sheetOpen || undefined}>
        <header
          className={`topbar${modalOpen ? ' topbar--veiled' : ''}`}
          aria-hidden={modalOpen ? true : undefined}
        >
          <button type="button" className="topbar__brand" onClick={() => go('home')}>
            <CrateMark size={22} labelled /> Card Crate
          </button>
          <div className="topbar__actions">
            {newRelease&&page==='home'&&<button type="button" className="release-pill" aria-label={'Update to '+newRelease} onClick={()=>{
              sessionStorage.setItem('cc.update.open','1')
              go('settings')
            }}>↑ {newRelease}</button>}
            <button
              type="button"
              className="icon-btn"
              aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() =>
                setSettings((current) => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' }))
              }
            >
              {settings.theme === 'dark' ? <SunIconInline /> : <MoonIconInline />}
            </button>
            <button
              type="button"
              className="icon-btn topbar__command"
              aria-label="Command palette"
              onClick={() => setPaletteOpen(true)}
            >
              <CommandIcon size={18} />
            </button>
          </div>
        </header>

        <main
          className={`main${modalOpen ? ' main--veiled' : ''}`}
          id="main"
          aria-hidden={modalOpen ? true : undefined}
        >
          {unboxOpen && (
            <Unboxing sound={settings.sounds}
              t={t}
              reducedMotion={settings.reduceMotion}
              onDone={() => {
                setUnboxOpen(false)
                setSettings((current) => ({ ...current, unboxed: true, onboarded: true }))
              }}
            />
          )}

          {introOpen && !unboxOpen && (introReplay || cards.length === 0) && (
            <Onboarding
              onDone={() => {
                setIntroOpen(false)
                setIntroReplay(false)
                setSettings((current) => ({ ...current, onboarded: true }))
                feedback('success')
              }}
              onLoadDemo={loadDemo}
            />
          )}

          {settings.privacyMode && page !== 'settings' && !unboxOpen && !introOpen &&
            <section className="privacy-screen"><CrateMark size={74}/><h1>Privacy Mode</h1>
              <p>{cards.length} cards · Balances and codes hidden</p><button className="btn btn--primary" onClick={()=>go('settings')}>Open settings</button>
            </section>}
          <Activity mode={!settings.privacyMode && page === 'home' ? 'visible' : 'hidden'}>
            {walletPage}
          </Activity>

          <Activity mode={!settings.privacyMode && page === 'insights' ? 'visible' : 'hidden'}>
            <InsightsPage onExpired={()=>go('shelf','expired','')}
              cards={cards}
              t={t}
              loading={loading}
              onOpenShelf={() => go('shelf')}
              onOpenPlan={() => setPlannerOpen(true)}
            />
          </Activity>

          <Activity mode={page === 'settings' ? 'visible' : 'hidden'}>
            <SettingsPage demoCount={demoCount} onRemoveDemo={removeDemo}
              settings={settings}
              t={t}
              onChange={(patch) => {
                if (patch.sounds === undefined && Object.entries(patch).some(([k,v]) =>
                  typeof v === 'boolean' && settings[k as keyof Settings] !== v)) sound('switch')
                setSettings(current => ({ ...current, ...patch }))
              }}
              cardCount={cards.length}
              lockEnabled={Boolean(lockConfig)}
              lockEncrypted={lockConfig?.encrypted !== false}
              biometricOn={Boolean(lockConfig?.biometricId)}
              notificationsGranted={notifGranted}
              onOpenLock={() => setLockSetup('new')}
              onRemoveLock={() => void turnOffLock()}
              lockMinutes={lockConfig?.autoLockMinutes ?? 2}
              onChangeLockMinutes={(minutes) => void changeLockMinutes(minutes)}
              onEnableNotifications={() => void enableNotifications()}
              onTestNotification={() => void testNotification()}
              onEncryptedBackup={() => void exportEncrypted()}
              onRestore={() => restoreRef.current?.click()}
              onExportCsv={exportCsv}
              onBackup={exportBackup}
              onExportText={exportText}
              onImportCsv={() => csvRef.current?.click()}
              onImportText={() => setImportOpen(true)}
              onLoadDemo={loadDemo}
              onClearData={() => void clearData()}
              onReplayOnboarding={() => {
                setIntroReplay(true)
                setIntroOpen(true)
              }}
              onReplayIntro={() => {
                setUnboxOpen(true)
              }}
            />
          </Activity>

          <Activity mode={!settings.privacyMode && page === 'shelf' ? 'visible' : 'hidden'}>
            <section className="page page--shelf">
              <header className="shelf__head">
                <div className="shelf__titleRow">
                  <p className="eyebrow">
                    {layout === 'belt' ? t('shelf.beltEyebrow') : t('shelf.title')}
                  </p>
                  <div className="shelf__menuWrap">
                    <button
                      type="button"
                      className="shelf__moreBtn"
                      aria-label={t('shelf.more')}
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      onClick={() => {
                        setMenuOpen((open) => !open)
                        setCatOpen(false)
                      }}
                    >
                      <span aria-hidden="true">⋯</span>
                    </button>
                    {menuOpen && (
                      <>
                        <button
                          type="button"
                          className="shelf__scrim"
                          aria-label={t('menu.close')}
                          onClick={() => setMenuOpen(false)}
                        />
                        <div
                          className="shelf__pop shelf__pop--menu"
                          role="menu"
                          aria-label={t('shelf.more')}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false)
                              openImport()
                            }}
                          >
                            <UploadIcon size={16} /> {t('shelf.import')}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false)
                              setScanOpen(true)
                            }}
                          >
                            <ScanIcon size={16} /> {t('shelf.scanCta')}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false)
                              openImport(undefined, 'paste')
                            }}
                          >
                            <PasteIcon size={16} /> {t('home.pasteText')}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="shelf__heading">
                  <h1 className="shelf__headingTitle">
                    <button
                      type="button"
                      className="shelf__catBtn"
                      aria-haspopup="listbox"
                      aria-expanded={catOpen}
                      aria-busy={loading}
                      onClick={() => {
                        setCatOpen((open) => !open)
                        setMenuOpen(false)
                      }}
                    >
                      <span className="shelf__catName">
                        {loading
                          ? t('shelf.reading')
                          : view==='expired' && !selectedBandMeta ? t('pane.urgency.expired') : t(selectedBandMeta?.labelKey ?? 'shelf.allBands')}
                      </span>
                      <span className="shelf__catCount">
                        {shelfCards.length}{' '}
                        {shelfCards.length === 1 ? t('shelf.card') : t('shelf.cards')}
                      </span>
                      <ChevronIcon size={15} className="shelf__catArrow" />
                    </button>
                  </h1>
                  {catOpen && (
                    <>
                      <button
                        type="button"
                        className="shelf__scrim"
                        aria-label={t('menu.close')}
                        onClick={() => setCatOpen(false)}
                      />
                      <div
                        className="shelf__pop shelf__pop--cats"
                        role="listbox"
                        aria-label={t('shelf.bands')}
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={category === 'all'}
                          className="shelf__catOption"
                          onClick={() => {
                            selectBand('all')
                            setCatOpen(false)
                          }}
                        >
                          <span className="shelf__catOptionName">{t('shelf.allBands')}</span>
                          <span className="shelf__catOptionCount">{catCounts.all}</span>
                        </button>
                        {BAND_META.map((meta) => {
                          return (
                            <button
                              key={meta.key}
                              type="button"
                              role="option"
                              aria-selected={category === meta.key}
                              className="shelf__catOption"
                              onClick={() => {
                                selectBand(meta.key)
                                setCatOpen(false)
                              }}
                            >
                              <span
                                className="chip__dot"
                                style={{ background: meta.accent }}
                                aria-hidden="true"
                              />
                              <span className="shelf__catOptionName">{t(meta.labelKey)}</span>
                              <span className="shelf__catOptionCount">
                                {catCounts.byCategory.get(meta.key) ?? 0}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>

                <div className="shelf__tools">
                  <div className={`search ${searchFocus ? 'is-focus' : ''}`}>
                    <SearchIcon size={17} />
                    <input
                      type="search"
                      value={query}
                      placeholder={t(roomySearch ? 'shelf.search' : 'shelf.searchShort')}
                      aria-label={t('shelf.search')}
                      onFocus={() => setSearchFocus(true)}
                      onBlur={() => setSearchFocus(false)}
                      onChange={(event) => {
                        setQuery(event.target.value)
                        setLimit(SHELF_PAGE)
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter') return
                        const matches = shelfCards
                        if (matches.length === 1) {
                          event.preventDefault()
                          setSelectedId(matches[0].id)
                          setDrawerId(matches[0].id)
                        }
                      }}
                    />
                    {query && (
                      <button
                        type="button"
                        className="search__clear"
                        onClick={() => setQuery('')}
                        aria-label={t('shelf.searchClear')}
                      >
                        <CloseIcon size={15} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className="shelf__filterBtn"
                    aria-haspopup="dialog"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen(true)}
                  >
                    <FilterIcon size={15} />
                    <span>{t('shelf.filters')}</span>
                    {sheetFilters > 0 && (
                      <span className="shelf__filterCount" aria-hidden="true">
                        {sheetFilters}
                      </span>
                    )}
                  </button>
                  {activeFilters > 0 && (
                    <button
                      type="button"
                      className="shelf__clearPill"
                      onClick={clearShelfFilters}
                      aria-label={t('shelf.clearFilters')}
                    >
                      <CloseIcon size={13} />
                      <span>{t('shelf.clearShort')}</span>
                    </button>
                  )}
                </div>
              </header>

              {showStacks && !folderKey && bands.length > 1 && (
                <div className="category-strip" role="group" aria-label={t('shelf.bands')}>
                  <button type="button" aria-pressed={category === 'all'} onClick={() => selectBand('all')}><img src="/covers/cat-other.webp" alt=""/>{t('shelf.allBands')}</button>
                  {bands.map(band => (
                    <button type="button" key={band.key} aria-pressed={category === band.key}
                      onClick={() => selectBand(band.key)}><img src={CATEGORY_COVERS[band.key].src} alt=""/>{t(band.labelKey)}</button>
                  ))}
                </div>
              )}

              {query.trim() !== '' && (
                <div className="shelf__active" role="group" aria-label={t('shelf.clearFilters')}>
                  <button type="button" className="chip chip--active" onClick={() => setQuery('')}>
                    “{query.trim()}”
                    <span className="chip__x" aria-hidden="true">
                      ✕
                    </span>
                  </button>
                </div>
              )}

              {(searchFocus || query) && (
                <p className="shelf__hint">
                  {t('shelf.hint')} <b>exp&lt;7</b> · <b>value&gt;500</b> · <b>has:pin</b> · <b>store:zomato</b>
                </p>
              )}

              <div
                className={`shelf__body${shelfWide && selectedCard ? ' shelf__body--split' : ''}`}
              >
                <div className="shelf__results">
              {view==='expired' && shelfCards.length>0 ? (
                <div className="pulse shop">
                  <strong>{t('insights.wasted')} · {money(shelfCards.reduce((sum,c)=>sum+c.value,0))}</strong>
                  {shelfCards.slice(0,limit).map(c=><button key={c.id} onClick={()=>setDrawerId(c.id)}>
                    <span>{c.brand}<small>{t('pane.urgency.expired')} · {formatDate(c.expiry)}</small></span><b>{money(c.value)} ↗</b>
                  </button>)}
                </div>
              ) : showStacks ? (
                merchantGrid
              ) : shelfCards.length === 0 ? (
                <div className="empty">
                  <TicketStubDoodle />
                  <DoodleScene category={category === 'all' ? 'Other' : category} />
                  <h2 className="empty__title">{t('shelf.empty')}</h2>
                  <p className="empty__body">{t('shelf.emptyBody')}</p>
                  <div className="empty__actions">
                    <button type="button" className="btn btn--primary" onClick={() => openImport()}>
                      <UploadIcon size={16} /> {t('home.import')}
                    </button>
                    <button type="button" className="btn" onClick={() => setScanOpen(true)}>
                      <ScanIcon size={16} /> {t('shelf.scanCta')}
                    </button>
                    {cards.length > 0 ? (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setQuery('')
                          applyShelfNav({ type: 'closeBand' })
                        }}
                      >
                        {t('shelf.clearFilters')}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : layout === 'belt' && !shelfWide ? (
                (() => {
                  const shown = pageOf(shelfCards, limit).shown
                  const live = shown.filter((card) => card.status !== 'used' && card.status !== 'archived')
                  const spent = shown.filter((card) => card.status === 'used' || card.status === 'archived')
                  return (
                    <div className="belt" key={`belt-${category}-${folderKey ?? ''}-${query}-${typeFilter}`}>
                      {live.map((card, index) => (
                        <VoucherTicket
                          key={card.id}
                          card={card}
                          index={index}
                          variant="compact"
                          copied={copiedId === card.id}
                          fresh={freshId === card.id}
                          onOpen={() => setDrawerId(card.id)}
                          onCopy={() => void copyCard(card)}
                          onCopyPin={() => void copyPin(card)}
                          t={t}
                        />
                      ))}
                      {spent.length > 0 && (
                        <section className="belt__archive" aria-label={t('shelf.archive')}>
                          <h2 className="belt__archiveTitle">{t('shelf.quietArchive')}</h2>
                          <div className="belt__archiveRows">
                            {spent.map((card, index) => (
                              <VoucherTicket
                                key={card.id}
                                card={card}
                                index={index}
                                variant="compact"
                                copied={copiedId === card.id}
                                fresh={freshId === card.id}
                                onOpen={() => setDrawerId(card.id)}
                                onCopy={() => void copyCard(card)}
                                onCopyPin={() => void copyPin(card)}
                                t={t}
                              />
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  )
                })()
              ) : (
                <div className={`shelf__groups shelf__groups--${shelfWide ? 'grid' : layout}`} key={`groups-${category}-${folderKey ?? ''}-${query}-${typeFilter}`}>
                  {groups.map((entry, groupIndex) => (
                    <section className="shelf__group" key={entry.key}>
                      {entry.label && (
                        <header className="shelf__groupHead">
                          <h2 className="shelf__groupTitle">{entry.label}</h2>
                          <span className="shelf__groupMeta">
                            {entry.cards.length} · {money(entry.cards.reduce((sum, card) => sum + card.value, 0))}
                          </span>
                        </header>
                      )}
                      <div className={layout === 'grid' || shelfWide ? 'grid' : 'list'}>
                        {entry.cards.map((card, index) => (
                          <VoucherTicket
                            key={card.id}
                            card={card}
                            index={index + groupIndex}
                            copied={copiedId === card.id}
                            fresh={freshId === card.id}
                            selected={shelfWide && selectedCard?.id === card.id}
                            zip={!(shelfWide && selectedCard?.id === card.id)}
                            onOpen={() => (shelfWide ? setSelectedId(card.id) : setDrawerId(card.id))}
                            onCopy={() => void copyCard(card)}
                            onCopyPin={() => void copyPin(card)}
                            t={t}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
                </div>
                {shelfWide && selectedCard && (
                  <ShelfPane
                    card={selectedCard}
                    t={t}
                    onOpen={() => setDrawerId(selectedCard.id)}
                    onCopyCode={() => void copyCard(selectedCard)}
                    onCopyPin={() => void copyPin(selectedCard)}
                  />
                )}
              </div>

              {group === 'store' && !expanded && shelfCards.length > STORE_PREVIEW && (
                <div className="shelf__more">
                  <button type="button" className="btn btn--block" onClick={() => setExpanded(true)}>
                    Show all cards in every store
                  </button>
                </div>
              )}

              {shelfCards.length > limit && (
                <div className="shelf__more">
                  <button type="button" className="btn btn--block" onClick={() => setLimit((value) => value + SHELF_PAGE)}>
                    Show {SHELF_PAGE} more <span className="panel__hint">{shelfCards.length - limit} left</span>
                  </button>
                </div>
              )}


            </section>
          </Activity>
        </main>

        <nav className="dock" aria-label={t('dock.pages')}>
          <span className="runner" aria-hidden="true" />
          <button
            type="button"
            className={`dock__link ${activePage === 'home' ? 'is-on' : ''}`}
            aria-current={activePage === 'home' ? 'page' : undefined}
            aria-label={t('nav.home')}
            onClick={() => go('home', undefined, undefined, true)}
          >
            <HomeTabIcon size={22} />
            <span>{t('nav.home')}</span>
          </button>
          <button
            type="button"
            className={`dock__link ${activePage === 'shelf' ? 'is-on' : ''}`}
            aria-current={activePage === 'shelf' ? 'page' : undefined}
            aria-label={t('nav.shelf')}
            onClick={() => go('shelf', undefined, undefined, true)}
          >
            <ShelfTabIcon size={22} />
            <span>{t('nav.shelf')}</span>
          </button>
          <button type="button" className="dock__scan" onClick={() => setScanOpen(true)} aria-label="Scan a screenshot">
            <ScanTabIcon size={26} />
            <span>{t('nav.scan')}</span>
          </button>
          <button
            type="button"
            className={`dock__link ${activePage === 'insights' ? 'is-on' : ''}`}
            aria-current={activePage === 'insights' ? 'page' : undefined}
            aria-label={t('nav.insights')}
            onClick={() => go('insights', undefined, undefined, true)}
          >
            <InsightsTabIcon size={22} />
            <span>{t('nav.insights')}</span>
          </button>
          <button
            type="button"
            className={`dock__link ${activePage === 'settings' ? 'is-on' : ''}`}
            aria-current={activePage === 'settings' ? 'page' : undefined}
            aria-label={t('nav.settings')}
            onClick={() => go('settings', undefined, undefined, true)}
          >
            <SettingsTabIcon size={22} />
            <span>{t('nav.settings')}</span>
          </button>
        </nav>
      </div>

      <div className="sr-only" aria-live="polite">
        {toasts.map((entry) => entry.title).join('. ')}
      </div>

      <div className="toasts">
        {toasts.map((entry) => (
          <div
            key={entry.id}
            className={`toast toast--${entry.tone}`}
            data-stamp={stampedId ? 'used' : undefined}
            role="status"
          >
            <span className="toast__mark" aria-hidden="true">
              {entry.tone === 'error' ? '!' : entry.tone === 'celebrate' ? '★' : <CopyIcon size={16} />}
            </span>
            <span className="toast__body">
              <span className="toast__title">{entry.title}</span>
              {entry.detail && <span className="toast__detail">{entry.detail}</span>}
            </span>
            {entry.action && (
              <button
                type="button"
                className="toast__undo toast__open"
                onClick={() => {
                  entry.action?.run()
                  setToasts((list) => list.filter((item) => item.id !== entry.id))
                }}
              >
                {entry.action.label}
              </button>
            )}
            {entry.undo && (
              <button type="button" className="toast__undo" onClick={entry.undo}>
                {t('action.undo')}
              </button>
            )}
            <span className="toast__timer" aria-hidden="true" />
          </div>
        ))}
      </div>

      {drawerCard && (
        <CardDrawer onPrice={paid=>{
          setCards(list=>list.map(c=>c.id===drawerCard.id?{...c,paid}:c))
          feedback('success')
        }}
          card={drawerCard}
          onClose={() => setDrawerId(null)}
          onCopy={copyCard}
          onCopyPin={copyPin}
          onSpend={logSpend}
          onUndoSpend={undoSpendEntry}
          onMarkUsed={markUsed}
          onCloseUnknown={closeUnknown}
          onEdit={(card) => setEditId(card.id)}
          onArchive={archiveCard}
          onPin={togglePin}
          onDelete={deleteCard}
          onGiveAway={giveAway}
          t={t}
        />
      )}

      {editCard && (
        <EditCardDialog existingCodes={existingCodes} card={editCard} onClose={() => setEditId(null)} onSave={saveEdit} onDelete={deleteCard} />
      )}

      {addOpen && (
        <AddCardDialog
          existingCodes={existingCodes}
          initialBrand={addBrand}
          onReview={(source) => {
            setAddOpen(false)
            setAddBrand(undefined)
            setReviewSource(source)
            setScanOpen(true)
          }}
          onClose={() => {
            setAddOpen(false)
            setAddBrand(undefined)
          }}
          onAdd={(card) => {
            addCards([card])
            setAddOpen(false)
            setAddBrand(undefined)
            go('shelf', 'all', '')
          }}
        />
      )}

      {importOpen && (
        <ImportVouchers
          key={`import-${importDrafts ? importDrafts.length : 0}-${importOpen}`}
          cards={cards}
          language={settings.language}
          reduceMotion={settings.reduceMotion}
          t={t}
          initialDrafts={importDrafts}
          startOnPaste={importPaste}
          onClose={() => {
            setImportOpen(false)
            setImportDrafts(undefined)
            setImportPaste(false)
          }}
          onSaved={saveImport}
          onUndo={undoImport}
          onManual={() => {
            setImportOpen(false)
            setAddOpen(true)
          }}
          onScan={() => {
            setImportOpen(false)
            setScanOpen(true)
          }}
          onViewShelf={() => {
            setImportOpen(false)
            go('shelf', 'all', '')
          }}
        />
      )}

      {scanOpen && (
        <ScanDialog paste={()=>{closeScanner();openImport(undefined,'paste')}} manual={()=>{closeScanner();setAddOpen(true)}} bulk={()=>{closeScanner();openImport()}}
          existingCodes={existingCodes}
          initialSource={reviewSource}
          onClose={closeScanner}
          onAdd={(incoming) => {
            addCards(incoming)
            closeScanner()
            go('shelf', 'all', '')
          }}
        />
      )}

      {plannerOpen && (
        <SpendPlanner
          cards={cards}
          onClose={() => setPlannerOpen(false)}
          onCopy={(card) => void copyCard(card)}
          onOpenCard={(id) => {
            setPlannerOpen(false)
            setDrawerId(id)
          }}
        />
      )}

      {filtersOpen && (
        <FiltersSheet
          category={category}
          view={view}
          sort={sort}
          bands={bands}
          resultCount={shelfCards.length}
          onCategory={(next) => {
            selectBand(next)
            setLimit(SHELF_PAGE)
          }}
          onView={(next) => {
            if (view !== next) feedback('filter')
            setView(next)
            setLimit(SHELF_PAGE)
          }}
          onSort={next => { if (sort !== next) feedback('filter'); setSort(next) }}
          onClear={clearShelfFilters}
          onClose={() => setFiltersOpen(false)}
          t={t}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        cards={cards}
        actions={paletteActions}
        onClose={() => setPaletteOpen(false)}
        onOpenCard={(id) => setDrawerId(id)}
        onSearch={(value) => {
          go('shelf', 'all')
          setQuery(value)
        }}
      />

      {lockSetup && <LockSetup enrolling={Boolean(lockConfig)} onClose={() => setLockSetup(null)} onSave={saveLock} />}

      {csv && (
        <CsvImport
          rows={csv.rows}
          fileName={csv.name}
          onClose={() => setCsv(null)}
          onImport={(imported) => {
            addCards(imported)
            setCsv(null)
            go('shelf', 'all', '')
          }}
        />
      )}

      <input
        ref={restoreRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Restore a backup file"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void restoreFile(file)
          event.target.value = ''
        }}
      />
      <input
        ref={csvRef}
        type="file"
        accept="text/csv,.csv"
        className="sr-only"
        aria-label="Import a CSV file"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) importCsvFile(file)
          event.target.value = ''
        }}
      />
    </div>
  )
}

function SunIconInline() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7" />
    </svg>
  )
}

function MoonIconInline() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.4 8.4 0 1 0 10.5 10.5Z" />
    </svg>
  )
}
