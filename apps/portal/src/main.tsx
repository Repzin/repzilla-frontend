import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionProvider, Toaster, startThemeSync } from '@repzin/ui';
import { App } from './app/app';
import { bootstrap } from './app/bootstrap';
import { AppProviders } from './app/providers';
import './styles/app.css';

bootstrap();
startThemeSync();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('#root element is missing from index.html');

createRoot(rootElement).render(
  <StrictMode>
    <MotionProvider>
      <AppProviders>
        <App />
      </AppProviders>
      <Toaster />
    </MotionProvider>
  </StrictMode>,
);
