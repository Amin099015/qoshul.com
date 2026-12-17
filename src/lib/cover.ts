// SVG qapaq şəkilləri — vitrin üçün etibarlı (offline-safe) vizual generatoru.
// Hər tur/məkan üçün brend rənglərində qradient + kataqoriya ikonu qaytarır.
const GRADIENTS = [
  ["#15803D", "#22c55e"],
  ["#F97316", "#fbbf24"],
  ["#2563EB", "#38bdf8"],
  ["#0F766E", "#14b8a6"],
  ["#7C3AED", "#a78bfa"],
  ["#B45309", "#f59e0b"],
  ["#BE123C", "#fb7185"],
  ["#1D4ED8", "#60a5fa"],
];

const ICONS: Record<string, string> = {
  mountain: `<path d="M12 3 L19 14 H16 L12 8 L9 12.5 L6.5 9 L5 14 H12" fill="white" opacity="0.92"/>`,
  bus: `<rect x="5" y="4" width="14" height="13" rx="3" fill="white" opacity="0.9"/><rect x="7" y="6" width="4" height="4" rx="1" fill="#0F172A"/><rect x="13" y="6" width="4" height="4" rx="1" fill="#0F172A"/><circle cx="8" cy="18" r="2" fill="white"/><circle cx="16" cy="18" r="2" fill="white"/>`,
  restaurant: `<path d="M6 3 v8 a3 3 0 0 0 6 0 V3 h2 v8 a3 3 0 0 0 6 0 V3 h2 v7 c0 3-2 5-4 5 v6 h-2 v-6 c-2 0-4-2-4-5 V3 z" fill="white" opacity="0.92" transform="scale(0.9) translate(1.5,1)"/>`,
  coffee: `<path d="M4 9 h13 v4 a5 5 0 0 1 -5 5 h-3 a5 5 0 0 1 -5 -5 z M17 10 h2 a2.5 2.5 0 0 1 0 5 h-2 M6 21 h12" stroke="white" stroke-width="2" fill="none" opacity="0.92"/>`,
  music: `<path d="M9 18 V5 l10-2 v12" stroke="white" stroke-width="2.4" fill="none" opacity="0.92"/><circle cx="6.5" cy="18" r="3" fill="white" opacity="0.92"/><circle cx="16.5" cy="15" r="3" fill="white" opacity="0.92"/>`,
  beach: `<circle cx="12" cy="8" r="4" fill="white" opacity="0.9"/><path d="M3 21 c3-5 7-8 9-8 s6 3 9 8 z" fill="white" opacity="0.85"/>`,
};

function svgCover(icon: string, gradientIdx: number, title: string): string {
  const [c1, c2] = GRADIENTS[gradientIdx % GRADIENTS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 24 24">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="24" height="24" fill="url(#g)"/>
  <circle cx="20" cy="4" r="1.4" fill="white" opacity="0.35"/>
  <circle cx="4" cy="20" r="1.1" fill="white" opacity="0.3"/>
  <circle cx="21" cy="20" r="0.8" fill="white" opacity="0.25"/>
  <g transform="translate(0,1.2) scale(1)">${ICONS[icon] ?? ICONS.mountain}</g>
  <text x="12" y="23" font-family="Arial" font-size="0.9" fill="white" text-anchor="middle" opacity="0.8">${escapeXml(title.slice(0, 30))}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function coverFor(category: string, title: string): string {
  const map: Record<string, [string, number]> = {
    // turlar
    "Dağçılıq": ["mountain", 0],
    "Ekoturizm": ["mountain", 3],
    "Daxili turlar": ["bus", 6],
    "Xarici turlar": ["beach", 7],
    "Aktiv turlar": ["mountain", 4],
    "Mədəni turlar": ["music", 2],
    // məkanlar
    "Restoran": ["restaurant", 1],
    "Kafe": ["coffee", 5],
    "Lounge": ["music", 6],
    "Pub": ["coffee", 7],
    "Əyləncə mərkəzi": ["music", 4],
  };
  const [icon, g] = map[category] ?? ["mountain", 0];
  return svgCover(icon, g, title);
}
