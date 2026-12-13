import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { reportError } from '@repzin/lib';

interface Props {
  /** Shown while the chunk loads and, if loading fails, instead of it. */
  fallback: ReactNode;
  children: ReactNode;
}

class ChunkErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // A chunk that can't load (offline, or replaced by a deploy) must not take the whole screen down.
    reportError(error, {
      kind: 'lazy-chunk',
      route: info.componentStack ? 'component' : undefined,
    });
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** For a small lazily loaded piece of UI: a failed chunk shows `fallback` instead of the route error page. */
export function LazyBoundary({ fallback, children }: Props) {
  return (
    <ChunkErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ChunkErrorBoundary>
  );
}
