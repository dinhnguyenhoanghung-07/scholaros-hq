import {createRoot} from 'react-dom/client';
import {AppErrorBoundary} from './components/AppErrorBoundary';
import {StorageBoot} from './components/StorageBoot';
import {registerScholarServiceWorker} from './utils/pwaInstall';
import './index.css';

registerScholarServiceWorker();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <StorageBoot />
  </AppErrorBoundary>
);
