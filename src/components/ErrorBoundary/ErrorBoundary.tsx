import { Component } from 'react';
import type { ErrorInfo } from 'react';

import { Button } from '@shared/components';
import { NOTIFICATION_TYPE, notification } from '../../services/notification';
import type { ErrorBoundaryProps, ErrorBoundaryState } from './types';

import './ErrorBoundary.css';

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Render error', error, info.componentStack);

    notification.add({
      text: 'Something went wrong',
      type: NOTIFICATION_TYPE.ERROR,
      description: error.message,
    });
  }

  componentDidUpdate(previous: ErrorBoundaryProps): void {
    const { resetKey } = this.props;

    if (this.state.error && previous.resetKey !== resetKey) {
      this.setState({ error: null });
    }
  }

  private handleRetry = (): void => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;

    if (!error) return this.props.children;

    return (
      <div className="error-boundary" role="alert">
        <h1 className="error-boundary__title">Something went wrong</h1>
        <p className="error-boundary__text">{error.message}</p>
        <p className="error-boundary__text">
          Try again or navigate to another page. Your data is still stored in this browser.
        </p>
        <Button variant="secondary" onClick={this.handleRetry}>Try again</Button>
      </div>
    );
  }
}
