/** Leaflet's stylesheet, put on the page once — by whichever map card is drawn first. */
let loaded = false;
export function ensureLeafletCSS(): void {
  if (loaded) return;
  loaded = true;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(link);
}
