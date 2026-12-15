import { Routes, Route, useLocation } from 'react-router-dom';

import './App.css';

import { useHydrate } from './hooks/useHydrate';
import { useTheme } from './hooks/useTheme';
import { MainMenu } from './components/MainMenu/MainMenu';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { Learn } from './pages/Learn/Learn';
import { Admin } from './pages/Admin/Admin';
import { About } from './pages/About/About';
import { Settings } from './pages/Settings/Settings';
import { PageNotFound } from './pages/PageNotFound/PageNotFound';
import { useUIStore } from './services/store/useUIStore';
import { MeaningFormModal } from './components/MeaningFormModal/MeaningFormModal';
import { ExamplePhraseFormModal } from './components/ExamplePhraseFormModal/ExamplePhraseFormModal';
import { ImportModal } from './components/ImportModal/ImportModal';
import { Button, NotificationList } from '@shared/components';
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary';

function App() {
  const { isHydrated, hydrateError, retry } = useHydrate();
  const { pathname } = useLocation();

  useTheme();
  const editableMeaning = useUIStore((s) => s.editableMeaning);
  const editablePhrase = useUIStore((s) => s.editablePhrase);
  const importModalOpen = useUIStore((s) => s.importModalOpen);

  return (
    <div className="app">
      {isHydrated && (
        <div className="app__header">
          <div className="app__nav-actions">
            <ThemeToggle />
            <MainMenu />
          </div>
        </div>
      )}

      <div className="app__content">
        {isHydrated ? (
          <ErrorBoundary resetKey={pathname}>
            <Routes>
              <Route index element={<Learn />} />
              <Route path="admin" element={<Admin />} />
              <Route path="about" element={<About />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<PageNotFound />} />
            </Routes>
          </ErrorBoundary>
        ) : hydrateError ? (
          <div className="app__error" role="alert">
            <h1 className="app__error-title">Could not load data</h1>
            <p className="app__error-text">{hydrateError}</p>
            <p className="app__error-text">
              Data lives in this browser. Check that storage access is allowed and try again.
            </p>
            <Button variant="secondary" onClick={retry}>Try again</Button>
          </div>
        ) : (
          <p className="app__loading">Loading...</p>
        )}
      </div>

      <NotificationList />
      <ErrorBoundary resetKey={pathname}>
        {editableMeaning && <MeaningFormModal />}
        {editablePhrase && <ExamplePhraseFormModal />}
        {importModalOpen && <ImportModal />}
      </ErrorBoundary>
    </div>
  );
}

export default App;
