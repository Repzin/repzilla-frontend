import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProbe } from '@repzin/ui';
import { env } from './env';
import './styles/app.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('#root element is missing from index.html');

createRoot(rootElement).render(
  <StrictMode>
    <ThemeProbe app="Console" mode={env.MODE} />
  </StrictMode>,
);
