import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './studio.css'
import './quick-tabs.css'
import './plus.css'
import './showcase.css'
import './mobile.css'
import './review.css'
import './show24.css'
import './finish.css'
import { registerServiceWorker } from './lib/notify'

type State = { error: Error | null }

class Boundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash" role="alert">
        <p className="eyebrow">Card Crate</p>
        <h1>This screen hit a snag.</h1>
        <p className="crash__detail">{this.state.error.message}</p>
        <div className="crash__row">
          <button type="button" className="btn btn--primary" onClick={() => location.reload()}>
            Reload
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              try {
                localStorage.clear()
              } catch {
                /* nothing else to clear */
              }
              indexedDB.deleteDatabase('card-crate')
              location.reload()
            }}
          >
            Reset saved data and reload
          </button>
        </div>
      </div>
    )
  }
}

function bootTheme() {
  try {
    const raw = localStorage.getItem('card-crate.settings.v1')
    const theme = raw ? (JSON.parse(raw) as { theme?: string }).theme : 'light'
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light'
  } catch {
    document.documentElement.dataset.theme = 'light'
  }
}

bootTheme()
void registerServiceWorker()

const container = document.getElementById('root')
if (container) {
  createRoot(container).render(
    <StrictMode>
      <Boundary>
        <App />
      </Boundary>
    </StrictMode>,
  )
  document.documentElement.setAttribute('data-booted', '1')
}
