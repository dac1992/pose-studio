import {
  Component,
  type ErrorInfo,
  type ReactNode,
} from 'react'

type ViewportErrorBoundaryProps = {
  children: ReactNode
  fallback: ReactNode
}

type ViewportErrorBoundaryState = {
  failed: boolean
}

export class ViewportErrorBoundary extends Component<
  ViewportErrorBoundaryProps,
  ViewportErrorBoundaryState
> {
  state: ViewportErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ViewportErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[viewport] 3D 渲染错误', error, info)
  }

  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
