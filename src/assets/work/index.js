/* ==========================================================================
   Projects page hero — the devices floating around "All my work & play".
   TO REPLACE an image: import another file and put it in `src`.
   `pos` = which part of the image shows (CSS object-position).
   `depth` = how much it follows the mouse.
   ========================================================================== */
import marcoDesktop from '../services/process-desktop.jpg';
import marcoPhone from '../services/process-phone.jpg';
import dashboards from '../categories/dashboards-systems.png';
import games from '../categories/game-design.png';
import interfaces from '../categories/interfaces-os.png';

export const WORK_DEVICES = [
  { kind: 'laptop', src: marcoDesktop, pos: 'top center', depth: 26 },
  { kind: 'dash', src: dashboards, pos: 'center 40%', depth: 34 },
  { kind: 'tv', src: games, pos: 'top center', depth: 18 },
  { kind: 'phone', src: marcoPhone, pos: 'top center', depth: 40 },
  { kind: 'watch', src: interfaces, pos: 'center', depth: 30 },
];
