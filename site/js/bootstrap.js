import { initialize } from './online.js';

if (!new URLSearchParams(location.search).has('video')) void initialize();
await import('./app.js?v=guarda-da-costa-63');
