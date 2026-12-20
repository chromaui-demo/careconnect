import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@careconnect/design-system';
import '@careconnect/design-system/styles';
import './shell/ehr-shell.css';
import { initTheme } from './shell/theme';
import App from './App';

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="ehr-app">
      <ToastProvider>
        <App />
      </ToastProvider>
    </div>
  </StrictMode>,
);
