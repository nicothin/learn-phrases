import { render, screen } from '@testing-library/react';

import { useStore } from '../../../services/store';
import { GistSyncButtons } from '../GistSyncButtons';

const originalSettings = useStore.getState().settings;

const renderButtons = () => render(<GistSyncButtons className="admin__gist-sync" />);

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
    const { container } = renderButtons();

    expect(container).toBeEmptyDOMElement();
  });

  test('renders both buttons with the page provided class', () => {
    setToken('token');

    const { container } = renderButtons();

    expect(container.firstChild).toHaveClass('admin__gist-sync');
    expect(screen.getByRole('button', { name: 'Save to gist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load from gist' })).toBeInTheDocument();
  });
});
