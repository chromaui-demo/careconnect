import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@careconnect/design-system';

interface Props {
  /** Changes (e.g. the route path) reset the boundary so navigating away recovers. */
  resetKey: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render errors in a page so the rest of the EHR (navigation, user menu) keeps working. */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page failed to render', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunkFailed = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(
      this.state.error.message,
    );
    return (
      <main className="ehr-status-page">
        <h1 className="ehr-status-page__title">This page could not be shown</h1>
        <p className="ehr-status-page__text">
          {chunkFailed
            ? 'The EHR may have been updated or the connection dropped. Reload to get the latest version.'
            : 'Something went wrong while showing this page. Nothing you saved earlier is affected. Try again, or go back to the tracking board.'}
        </p>
        <details className="ehr-status-page__detail">
          <summary>Technical details for support</summary>
          <code>{this.state.error.message || 'Unknown error'}</code>
        </details>
        <div className="ehr-status-page__actions">
          <Button onClick={() => (chunkFailed ? window.location.reload() : this.setState({ error: null }))}>
            {chunkFailed ? 'Reload' : 'Try again'}
          </Button>
          <Link className="ehr-status-page__link" to="/visits">
            Go to tracking board
          </Link>
        </div>
      </main>
    );
  }
}
