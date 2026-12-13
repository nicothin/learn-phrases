import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { useStore } from '../../../services/store';
import { GistSyncButtons } from '../GistSyncButtons';

const originalSettings = useStore.getState().settings;

const renderAt = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <GistSyncButtons />
  </MemoryRouter>,
);

const setToken = (githubToken: string) => {
  useStore.setState({
    settings: { ...originalSettings, githubToken },
  });
};

describe('GistSyncButtons', () => {
  afterEach(() => {
    useStore.setState({ settings: originalSettings });
  });

  test('renders nothing without a token', () => {
    renderAt('/');

    expect(screen.queryByRole('button', { name: 'Save to gist' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load from gist' })).not.toBeInTheDocument();
  });

  test('renders both buttons when a token is set', () => {
    setToken('token');

    renderAt('/');

    expect(screen.getByRole('button', { name: 'Save to gist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load from gist' })).toBeInTheDocument();
  });

  test('stays hidden on the settings page', () => {
    setToken('token');

    renderAt('/settings');

    expect(screen.queryByRole('button', { name: 'Save to gist' })).not.toBeInTheDocument();
  });
});
