import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter-tight';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import 'lenis/dist/lenis.css';
import './styles/global.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);
