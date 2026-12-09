import { Component } from 'react'

/* Catches render errors anywhere below it so one broken page shows a
 * recoverable message instead of a blank white screen with no nav. */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 16,
        padding: 24, textAlign: 'center', fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <div style={{ fontSize: 48 }}>⚠️</div>
        <h4 style={{ fontWeight: 800, color: '#2a1205', margin: 0 }}>Something went wrong</h4>
        <p style={{ color: '#64748b', maxWidth: 420, margin: 0 }}>
          This page hit an unexpected error. Try reloading — if it keeps happening, let the admin know what you were doing.
        </p>
        <button
          onClick={() => { this.setState({ error: null }); window.location.reload() }}
          style={{
            background: 'linear-gradient(135deg, #9a3412, #f97316)', color: '#fff',
            border: 'none', borderRadius: 10, padding: '10px 24px', fontWeight: 700,
            fontSize: 14, cursor: 'pointer',
          }}>
          Reload Page
        </button>
      </div>
    )
  }
}
