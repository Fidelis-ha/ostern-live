/**
 * ostern-live.de — React 19 Entry Point (Bibel §2, DEC-002)
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { RootApp } from './ui/RootApp';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>,
);
