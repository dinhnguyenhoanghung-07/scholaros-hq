import {createRoot} from 'react-dom/client';
import {AppErrorBoundary} from './components/AppErrorBoundary';
import {StorageBoot} from './components/StorageBoot';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <StorageBoot />
  </AppErrorBoundary>
);
