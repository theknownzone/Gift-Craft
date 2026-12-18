import {PrivacyTools} from './Pulse'
import { CURRENCIES, type Settings } from '../lib/settings'
import { money } from '../lib/cards'
import type { Translate } from '../lib/i18n'
import { LANGUAGES } from '../lib/i18n'
import { readHistory } from '../lib/importHistory'
import { PouchScene, ZipPullDoodle } from './Doodles'
import { AppUpdates } from './AppUpdates'
import { TearReveal } from './TearReveal'
import {
  ArrowIcon,
  CalendarIcon,
  DownloadIcon,
  FeelIcon,
  LockIcon,
  MoonIcon,
  PasteIcon,
  RefreshIcon,
  SparkIcon,
  SunIcon,
  UploadIcon,
  VaultIcon,
} from './Icons'

type Props = {
  settings: Settings
  t: Translate
  onChange: (patch: Partial<Settings>) => void
  cardCount: number
  lockEnabled: boolean
  lockEncrypted: boolean
  biometricOn: boolean
  notificationsGranted: boolean
  onOpenLock: () => void
  onRemoveLock: () => void
  lockMinutes: number
  onChangeLockMinutes: (minutes: number) => void
  onEnableNotifications: () => void
  onTestNotification: () => void
  onEncryptedBackup: () => void
  onRestore: () => void
  onExportCsv: () => void
  onBackup: () => void
  onExportText: () => void
  onImportCsv: () => void
  onImportText: () => void
  onLoadDemo: () => void
  onClearData: () => void
  onReplayOnboarding: () => void
  onReplayIntro: () => void
}

const REMINDER_CHOICES = [30, 14, 7, 3, 1, 0]
const LOCK_CHOICES = [1, 2, 5, 15, 30]
const ACCENTS = [
  { id: 'brick' as const, labelKey: 'accent.brick' },
  { id: 'teal' as const, labelKey: 'accent.teal' },
  { id: 'violet' as const, labelKey: 'accent.violet' },
  { id: 'forest' as const, labelKey: 'accent.forest' },
]

const GROUPS = [
  { id: 'set-look', key: 'settings.jumpLook' },
  { id: 'set-feel', key: 'settings.jumpFeel' },
  { id: 'set-remind', key: 'settings.jumpRemind' },
  { id: 'set-privacy', key: 'settings.jumpPrivacy' },
]

function Row({
  label,
  hint,
  value,
  stack,
  onPress,
  children,
}: {
  label: string
  hint?: string
  /** Current setting, shown on the label line as "Theme · Dark". */
  value?: string
  /** Control takes its own full-width line under the label (wide widgets). */
  stack?: boolean
  /** The labelled surface toggles too; the control stops the event itself. */
  onPress?: () => void
  children: React.ReactNode
}) {
  return (
    <div
      className={['setting-row', stack ? 'setting-row--stack' : '', onPress ? 'setting-row--tap' : '']
        .filter(Boolean)
        .join(' ')}
      onClick={onPress}
    >
      <div className="setting-row__text">
        <p className="setting-row__label">
          {label}
          {value && <span className="setting-row__value"> · {value}</span>}
        </p>
        {hint && <p className="setting-row__hint">{hint}</p>}
      </div>
      <div className="setting-row__control">{children}</div>
    </div>
  )
}

const GROUP_ART:Record<string,string>={'set-look':'paint','set-feel':'sound','set-remind':'bell','set-privacy':'lock'}
function Group({
  id,
  icon,
  title,
  blurb,
  children,
}: {
  id: string
  icon: React.ReactNode
  title: string
  blurb: string
  children: React.ReactNode
}) {
  return (
    <section className="settings-group" aria-labelledby={`${id}-title`} id={id}>
      <header className="settings-group__head">
        <span className="settings-group__tile" aria-hidden="true">
          {GROUP_ART[id]?<img src={'/props/'+GROUP_ART[id]+'.webp'} alt=""/>:icon}
        </span>
        <div className="settings-group__text">
          <h2 className="settings-group__title" id={`${id}-title`}>
            {title}
          </h2>
          <p className="settings-group__blurb">{blurb}</p>
        </div>
      </header>
      {children}
    </section>
  )
}

function Switch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`switch ${on ? 'is-on' : ''}`}
      onClick={(event) => {
        // The whole row is tappable; the switch must not toggle twice.
        event.stopPropagation()
        onToggle()
      }}
    >
      <span className="switch__word" aria-hidden="true">
        {on ? 'ON' : 'OFF'}
      </span>
      <span className="switch__dot" />
    </button>
  )
}

export function SettingsPage({
  settings,
  t,
  onChange,
  cardCount,
  lockEnabled,
  lockEncrypted,
  biometricOn,
  notificationsGranted,
  onOpenLock,
  onRemoveLock,
  lockMinutes,
  onChangeLockMinutes,
  onEnableNotifications,
  onTestNotification,
  onEncryptedBackup,
  onRestore,
  onExportCsv,
  onBackup,
  onExportText,
  onImportCsv,
  onImportText,
  onLoadDemo,
  onClearData,
  onReplayOnboarding,
  onReplayIntro,
}: Props) {
  const reminders = settings.reminderDays
  const nativeAlerts=!!window.CrateAlerts
  const lastImport = readHistory()[0]
  const permission = notificationsGranted ? t('settings.allowed') : t('settings.notAllowed')

  const jump = (id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    target.scrollIntoView({
      behavior: settings.reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }

  return (
    <section className="page page--settings">
      <header className="settings-hero">
        <div className="settings-hero__top">
          <p className="eyebrow">{t('settings.eyebrow')}</p>
          <span className="settings-hero__badge">
            {cardCount} {cardCount === 1 ? t('shelf.voucherOne') : t('shelf.voucherMany')}
          </span>
        </div>
        <h1 className="settings-hero__title">{t('settings.heroTitle')}</h1>
        <p className="settings-hero__sub">{t('settings.heroSub')}</p>
        <span className="settings-hero__art" aria-hidden="true">
          <PouchScene state="empty" />
        </span>
        <dl className="settings-hero__stats">
          <div>
            <dt>{t('settings.statSaved')}</dt>
            <dd>{cardCount}</dd>
          </div>
          <div>
            <dt>{t('settings.statLock')}</dt>
            <dd>{lockEnabled ? t('settings.on') : t('settings.off')}</dd>
          </div>
          <div>
            <dt>{t('settings.statLang')}</dt>
            <dd>{settings.language === 'hi' ? 'हिंदी' : 'English'}</dd>
          </div>
        </dl>
      </header>

      <div className="settings-quick">
        <button type="button" className="quick-card quick-card--backup" onClick={onBackup}>
          <span className="quick-card__icon" aria-hidden="true">
            <DownloadIcon size={22} />
          </span>
          <span className="quick-card__text">
            <span className="quick-card__label">{t('settings.quickBackup')}</span>
            <span className="quick-card__hint">{t('settings.quickBackupHint')}</span>
          </span>
          <ArrowIcon size={16} />
        </button>
        <button type="button" className="quick-card" onClick={onImportText}>
          <span className="quick-card__icon" aria-hidden="true">
            <PasteIcon size={22} />
          </span>
          <span className="quick-card__text">
            <span className="quick-card__label">{t('settings.quickImport')}</span>
            <span className="quick-card__hint">{t('settings.quickImportHint')}</span>
          </span>
          <ArrowIcon size={16} />
        </button>
      </div>

      <nav className="settings-jump" aria-label={t('settings.jumpLabel')}>
        {GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            className="settings-jump__item"
            onClick={() => jump(group.id)}
          >
            {t(group.key)}
          </button>
        ))}
      </nav>

      <div className="settings-list">
        <Group
          id="set-look"
          icon={<SparkIcon size={22} />}
          title={t('settings.appearance')}
          blurb={t('settings.lookBlurb')}
        >
          <Row
            label={t('settings.theme')}
            hint={t('settings.themeHint')}
            value={settings.theme === 'dark' ? t('settings.dark') : t('settings.light')}
          >
            <div className="segmented" role="group" aria-label={t('settings.theme')}>
              <button
                type="button"
                className={settings.theme === 'light' ? 'is-on' : ''}
                aria-pressed={settings.theme === 'light'}
                onClick={() => onChange({ theme: 'light' })}
              >
                <SunIcon size={15} /> {t('settings.light')}
              </button>
              <button
                type="button"
                className={settings.theme === 'dark' ? 'is-on' : ''}
                aria-pressed={settings.theme === 'dark'}
                onClick={() => onChange({ theme: 'dark' })}
              >
                <MoonIcon size={15} /> {t('settings.dark')}
              </button>
            </div>
          </Row>
          <Row
            label={t('settings.accent')}
            hint={t('settings.accentHint')}
            value={t(ACCENTS.find((entry) => entry.id === settings.accent)?.labelKey ?? 'accent.brick')}
          >
            <div className="swatches" role="group" aria-label={t('settings.accent')}>
              {ACCENTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`swatch swatch--${entry.id} ${settings.accent === entry.id ? 'is-on' : ''}`}
                  aria-pressed={settings.accent === entry.id}
                  aria-label={t(entry.labelKey)}
                  title={t(entry.labelKey)}
                  onClick={() => onChange({ accent: entry.id })}
                >
                  <span className="sr-only">{t(entry.labelKey)}</span>
                </button>
              ))}
            </div>
          </Row>
          <div className="sample">
            <p className="sample__label">{t('settings.sampleTitle')}</p>
            <div className="sample__ticket">
              <span className="sample__ribbon" aria-hidden="true" />
              <span className="sample__value">{money(50000)}</span>
              <span className="sample__meta">{t('settings.sampleMeta')}</span>
              <span className="sample__chip">{t('card.useFirst')}</span>
            </div>
            <p className="sample__hint">{t('settings.sampleHint')}</p>
          </div>
          <Row
            label={t('settings.language')}
            hint={t('settings.languageHint')}
            value={settings.language === 'hi' ? 'हिंदी' : 'English'}
          >
            <div className="segmented" role="group" aria-label={t('settings.language')}>
              {LANGUAGES.map((language) => (
                <button
                  key={language.value}
                  type="button"
                  className={settings.language === language.value ? 'is-on' : ''}
                  aria-pressed={settings.language === language.value}
                  onClick={() => onChange({ language: language.value })}
                >
                  {language.label}
                </button>
              ))}
            </div>
          </Row>
          <Row label={t('settings.currency')} hint={t('settings.currencyHint')}>
            <select
              className="field field--select"
              value={settings.currency}
              aria-label={t('settings.currency')}
              onChange={(event) => onChange({ currency: event.target.value as Settings['currency'] })}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} · {currency.label}
                </option>
              ))}
            </select>
          </Row>
        </Group>

        <Group
          id="set-feel"
          icon={<FeelIcon size={22} />}
          title={t('settings.soundTouch')}
          blurb={t('settings.feelBlurb')}
        >
          <Row
            label={t('settings.sound')}
            hint={t('settings.soundHint')}
            value={settings.sounds ? t('settings.on') : t('settings.off')}
            onPress={() => onChange({ sounds: !settings.sounds })}
          >
            <Switch
              on={settings.sounds}
              label={t('settings.sound')}
              onToggle={() => onChange({ sounds: !settings.sounds })}
            />
          </Row>
          <Row
            label={t('settings.haptics')}
            hint={t('settings.hapticsHint')}
            value={settings.haptics ? t('settings.on') : t('settings.off')}
            onPress={() => onChange({ haptics: !settings.haptics })}
          >
            <Switch
              on={settings.haptics}
              label={t('settings.haptics')}
              onToggle={() => onChange({ haptics: !settings.haptics })}
            />
          </Row>
          <Row
            label={t('settings.reduceMotion')}
            hint={t('settings.reduceMotionHint')}
            value={settings.reduceMotion ? t('settings.on') : t('settings.off')}
            onPress={() => onChange({ reduceMotion: !settings.reduceMotion })}
          >
            <Switch
              label={t('settings.reduceMotion')}
              on={settings.reduceMotion}
              onToggle={() => onChange({ reduceMotion: !settings.reduceMotion })}
            />
          </Row>
        </Group>

        {/* Its own full-width row, directly under the switches it demonstrates. */}
        <section className="zipcard" aria-labelledby="try-zip-title">
          <div className="zipcard__head">
            <ZipPullDoodle className="zipcard__doodle" />
            <div className="zipcard__text">
              <h3 className="zipcard__title" id="try-zip-title">
                {t('settings.tryZip')}
              </h3>
              <p className="zipcard__hint">{t('settings.tryZipHint')}</p>
            </div>
          </div>
          <div className="zipcard__demo">
            <TearReveal code="CRATE-4412" pin="0921" brand="Card Crate" t={t} />
          </div>
          <p className="settings-helper">{t('settings.zipHelper')}</p>
        </section>

        <Group
          id="set-remind"
          icon={<CalendarIcon size={22} />}
          title={t('settings.reminders')}
          blurb={t('settings.remindBlurb')}
        >
          <p className="setting-note">{nativeAlerts?
            'Android checks around 9 AM local time, outside quiet hours. Delivery may be delayed by battery settings. Only dates and counts are scheduled.':
            'Web reminders are checked while Card Crate is open. Keep notifications allowed. A closed browser cannot schedule offline alerts here.'}</p>
          <Row label={t('settings.remindMe')} hint={t('settings.remindHint')}>
            <div className="chip-grid">
              {REMINDER_CHOICES.map((day) => {
                const on = reminders.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    className={`chip ${on ? 'is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() =>
                      onChange({
                        reminderDays: (on ? reminders.filter((entry) => entry !== day) : [...reminders, day]).sort(
                          (a, b) => b - a,
                        ),
                      })
                    }
                  >
                    {day === 0 ? t('settings.onTheDay') : `${day}d`}
                  </button>
                )
              })}
            </div>
          </Row>
          <Row
            label={t('settings.quietHours')}
            hint={
              settings.quietHours
                ? `${t('settings.quietMuted')} ${settings.quietHours.from}:00–${settings.quietHours.to}:00`
                : t('settings.quietOff')
            }
          >
            <div className="quiet">
              <select
                className="field field--select"
                aria-label={t('settings.quietStart')}
                value={settings.quietHours?.from ?? 22}
                onChange={(event) =>
                  onChange({
                    quietHours: {
                      from: Number(event.target.value),
                      to: settings.quietHours?.to ?? 7,
                    },
                  })
                }
              >
                {Array.from({ length: 24 }, (_, hour) => (
                  <option key={hour} value={hour}>
                    {`${hour}`.padStart(2, '0')}:00
                  </option>
                ))}
              </select>
              <span aria-hidden="true">→</span>
              <select
                className="field field--select"
                aria-label={t('settings.quietEnd')}
                value={settings.quietHours?.to ?? 7}
                onChange={(event) =>
                  onChange({
                    quietHours: {
                      from: settings.quietHours?.from ?? 22,
                      to: Number(event.target.value),
                    },
                  })
                }
              >
                {Array.from({ length: 24 }, (_, hour) => (
                  <option key={hour} value={hour}>
                    {`${hour}`.padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
          </Row>
          <Row label={t('settings.permission')} hint={t('settings.permissionHint')}>
            <span className={`state-pill ${notificationsGranted ? 'is-on' : ''}`}>{permission}</span>
          </Row>
          <Row
            label={t('settings.notifications')}
            hint={notificationsGranted ? t('settings.notificationsOn') : t('settings.notificationsOff')}
          >
            <div className="row-actions">
              <button type="button" className="btn" onClick={settings.notifications && notificationsGranted?()=>onChange({notifications:false}):onEnableNotifications}>
                {settings.notifications && notificationsGranted
                  ? (settings.language==='hi'?'बंद करें':'Turn off')
                  : t('settings.notificationsAllow')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={onTestNotification}>
                {t('settings.notificationsTest')}
              </button>
            </div>
          </Row>
          <p className="setting-note">
            {window.CrateAlerts?.settings && !notificationsGranted && <button type="button" className="link" onClick={()=>window.CrateAlerts?.settings?.()}>Open Android notification settings</button>}
            {!reminders.length?'Choose at least one day to receive reminders.':settings.notifications&&notificationsGranted?'Reminders enabled · '+reminders.map(d=>d===0?'Expiry day':d+'d before').join(' · '):'Reminders are off.'}
          </p>
        </Group>

        <Group
          id="set-privacy"
          icon={<LockIcon size={22} />}
          title={t('settings.privacyData')}
          blurb={t('settings.privacyBlurb')}
        >
          <PrivacyTools settings={settings} change={onChange} lock={lockEnabled}/>
          <Row label="Privacy Mode" hint="Cover Home, Shelf and Insights until switched off. Use App lock to protect access." value={settings.privacyMode?'ON':'OFF'} onPress={()=>onChange({privacyMode:!settings.privacyMode})}>
            <Switch on={!!settings.privacyMode} label="Privacy Mode" onToggle={()=>onChange({privacyMode:!settings.privacyMode})}/>
          </Row>
          <h3 className="settings-sub-title">{t('settings.lockTitle')}</h3>
          <Row
            label={t('settings.lock')}
            value={
              lockEnabled ? `${t('settings.after')} ${lockMinutes} ${t('settings.min')}` : t('settings.off')
            }
            hint={
              lockEnabled
                ? lockEncrypted
                  ? biometricOn
                    ? t('settings.lockOnBio')
                    : t('settings.lockOn')
                  : t('settings.lockPinOnly')
                : t('settings.lockOff')
            }
          >
            <div className="row-actions">
              <button type="button" className="btn" onClick={onOpenLock}>
                {lockEnabled ? t('settings.changePin') : t('settings.setPin')}
              </button>
              {lockEnabled && (
                <button type="button" className="btn btn--danger" onClick={onRemoveLock}>
                  {t('settings.turnOff')}
                </button>
              )}
            </div>
            {lockEnabled && (
              <label className="setting-sub">
                <span>{t('settings.lockAfter')}</span>
                <select
                  className="field field--select"
                  value={lockMinutes}
                  onChange={(event) => onChangeLockMinutes(Number(event.target.value))}
                >
                  {LOCK_CHOICES.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} {t('settings.min')}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </Row>

          <div className="data-rows">
            <button type="button" className="data-row" onClick={onEncryptedBackup}>
              <LockIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.encrypted')}</span>
                <span className="data-row__hint">{t('data.encryptedHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onBackup}>
              <DownloadIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('export.backup')}</span>
                <span className="data-row__hint">{t('data.backupHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onExportCsv}>
              <DownloadIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.csv')}</span>
                <span className="data-row__hint">{t('data.csvHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onExportText}>
              <PasteIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('export.codes')}</span>
                <span className="data-row__hint">{t('data.codesHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onRestore}>
              <UploadIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('export.restore')}</span>
                <span className="data-row__hint">{t('data.restoreHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onImportText}>
              <SparkIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.importHistory')}</span>
                <span className="data-row__hint">
                  {lastImport
                    ? `${lastImport.saved} ${t('data.saved')} · ${new Date(lastImport.at).toLocaleDateString(
                        'en-IN',
                        { day: 'numeric', month: 'short' },
                      )} · ${t('data.importHistoryOpen')}`
                    : t('data.importHistoryEmpty')}
                </span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onImportText}>
              <UploadIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.importTxt')}</span>
                <span className="data-row__hint">{t('data.importTxtHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onImportCsv}>
              <DownloadIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.importCsv')}</span>
                <span className="data-row__hint">{t('data.importCsvHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onLoadDemo}>
              <VaultIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.demo')}</span>
                <span className="data-row__hint">{t('data.demoHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onReplayIntro}>
              <SparkIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.replay')}</span>
                <span className="data-row__hint">{t('data.replayHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
            <button type="button" className="data-row" onClick={onReplayOnboarding}>
              <SparkIcon size={18} />
              <span className="data-row__text">
                <span className="data-row__label">{t('data.tour')}</span>
                <span className="data-row__hint">{t('data.tourHint')}</span>
              </span>
              <ArrowIcon size={16} />
            </button>
          </div>

          <p className="setting-note">
            {cardCount}{' '}
            {cardCount === 1 ? t('settings.storedOne') : t('settings.storedMany')}
          </p>
        </Group>

        <Group
          id="set-updates"
          icon={<RefreshIcon size={22} />}
          title={t('settings.updates')}
          blurb={t('settings.updatesBlurb')}
        >
          <p className="setting-note">Saved on this device. Before updating or switching phones, keep a password-locked backup. Uninstalling or clearing storage can erase your vault.</p>
          <button type="button" className="btn" onClick={onEncryptedBackup}>{t('data.encrypted')}</button>
          <AppUpdates t={t} />
        </Group>

        <section className="settings-danger" aria-labelledby="set-danger-title">
          <h2 className="settings-group__title" id="set-danger-title">
            {t('settings.dangerZone')}
          </h2>
          <p className="setting-note">{t('settings.dangerHint')}</p>
          <button type="button" className="btn btn--danger settings-danger__btn" onClick={onClearData}>
            {t('settings.clearData')}
          </button>
        </section>
      </div>

      <footer className="settings-foot">
        <p>{t('settings.footer')}</p>
        <p className="settings-foot__meta">{t('settings.footerMeta')}</p>
      </footer>
    </section>
  )
}
