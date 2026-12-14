import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, test, vi } from 'vitest';

import { ErrorBoundary } from '../ErrorBoundary';

type BombProps = {
  throws: boolean;
};

const Bomb = ({ throws }: BombProps) => {
  if (throws) throw new Error('boom');

  return <p>safe content</p>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockReturnValue();
  });

  test('renders children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText('safe content')).toBeInTheDocument();
  });

  test('shows a fallback instead of a blank screen', () => {
    render(
      <ErrorBoundary>
        <Bomb throws />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('boom')).toBeInTheDocument();
  });

  test('clears the error when the reset key changes', () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/learn">
        <Bomb throws />
      </ErrorBoundary>,
    );

    rerender(
      <ErrorBoundary resetKey="/admin">
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText('safe content')).toBeInTheDocument();
  });

  test('retries the render after a click', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ErrorBoundary>
        <Bomb throws />
      </ErrorBoundary>,
    );

    rerender(
      <ErrorBoundary>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('safe content')).toBeInTheDocument();
  });
});
