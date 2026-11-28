import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('IELTS YouTube Lab render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="text-2xl font-semibold text-white">Something went wrong</h1>
          <p className="mt-3 text-slate-400">
            The page could not be rendered. Reload to try again, or open the video library.
          </p>
          <pre className="mt-6 overflow-auto rounded-xl border border-white/10 bg-black/30 p-4 text-left text-xs text-rose-300">
            {this.state.error.message}
          </pre>
          <a className="mt-6 inline-block rounded-xl bg-accent px-5 py-2.5 font-semibold text-ink" href="#/library">
            Open library
          </a>
        </main>
      )
    }
    return this.props.children
  }
}
