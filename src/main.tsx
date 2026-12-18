import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { initNative } from './native';
import { installDiagnostics } from './feedback';

installDiagnostics();

if (import.meta.env.DEV) import('./devSeed').then((m) => m.devHash());
if (import.meta.env.DEV && location.hash.includes('still')) document.documentElement.classList.add('still');
createRoot(document.getElementById('root')!).render(<App />);
initNative();
