import { initialize } from './online.js';
if (!new URLSearchParams(location.search).has('video')) await initialize();
await import('./app.js?v=ritmo-26-fuga');
