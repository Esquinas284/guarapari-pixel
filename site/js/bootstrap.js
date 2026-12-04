import { initialize } from './online.js';

if (!new URLSearchParams(location.search).has('video')) void initialize();
await import('./app.js?v=costa-do-sol-59');
