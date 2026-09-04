const fs = require('fs');
const path = require('path');

const dirs = [
  path.join(process.cwd(), 'public', 'images'),
  path.join(process.cwd(), 'public', 'images', 'products'),
  path.join(process.cwd(), 'public', 'images', 'banners'),
];

for (const d of dirs) {
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d, { recursive: true });
  }
}

// 1x1 transparent PNG or clean SVG placeholder generator
function createSvgImage(title, subtitle, color = '#ff5722') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b132b"/>
      <stop offset="50%" stop-color="#1c2541"/>
      <stop offset="100%" stop-color="#0b132b"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <rect x="40" y="40" width="720" height="520" rx="20" fill="none" stroke="${color}" stroke-opacity="0.3" stroke-width="2"/>
  <circle cx="400" cy="240" r="70" fill="${color}" fill-opacity="0.1" stroke="${color}" stroke-width="3"/>
  <path d="M400 195 L440 230 L425 285 L375 285 L360 230 Z" fill="none" stroke="${color}" stroke-width="4"/>
  <text x="400" y="380" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">${title}</text>
  <text x="400" y="420" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="14" fill="#64ffda" text-anchor="middle">${subtitle}</text>
  <text x="400" y="460" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="11" fill="#94a3b8" text-anchor="middle">ARMORTHERM™ INDUSTRIAL THERMAL INSULATION</text>
</svg>`;
}

const productFiles = [
  { file: 'glass-wool-blanket.jpg', title: 'Centrifugal Glass Wool Blanket', sub: 'Class A1 Fireproof Thermal Insulation' },
  { file: 'glass-wool-board.jpg', title: 'High-Density Glass Wool Board', sub: 'Wall & Curtain Wall Acoustic Slab' },
  { file: 'rubber-foam-sheet.jpg', title: 'Rubber Foam Sheet & Roll', sub: 'Closed-Cell HVAC Anti-Condensation' },
  { file: 'rubber-foam-tube.jpg', title: 'Rubber Foam Pipe Tube', sub: 'Air Conditioning Copper Pipe Insulation' },
  { file: 'acoustic-panel.jpg', title: 'Fabric Acoustic Panel', sub: 'Architectural & Studio Soundproofing' },
  { file: 'removable-jacket-valve.jpg', title: 'Removable Insulation Jacket', sub: 'Custom Valve & Flange Thermal Blanket' },
  { file: 'glass-wool-banner.jpg', title: 'Glass Wool Products', sub: 'Building Walls & HVAC Solutions' },
  { file: 'rubber-foam-banner.jpg', title: 'Rubber Foam Products', sub: 'Air Conditioning & Piping Systems' },
  { file: 'acoustic-banner.jpg', title: 'Acoustic Soundproofing', sub: 'High NRC Architectural Panels' },
  { file: 'jacket-banner.jpg', title: 'Removable Jackets', sub: 'Tailored Industrial Thermal Covers' },
];

for (const p of productFiles) {
  const targetPath = path.join(process.cwd(), 'public', 'images', 'products', p.file);
  if (!fs.existsSync(targetPath)) {
    fs.writeFileSync(targetPath, createSvgImage(p.title, p.sub));
    console.log(`Generated ${targetPath}`);
  }
}

const bannerFiles = [
  { file: 'glass-wool-hero.jpg', title: 'Glass Wool & Rubber Foam Systems', sub: 'ISO9001 & CE Certified Direct Manufacturer' },
  { file: 'rubber-foam-hero.jpg', title: 'Closed-Cell Rubber Foam Series', sub: 'Class 0 Flame Retardant & Anti-Condensation' },
  { file: 'acoustic-hero.jpg', title: 'Acoustic Soundproofing Panels', sub: 'NRC 0.95+ High Performance Noise Reduction' },
];

for (const b of bannerFiles) {
  const targetPath = path.join(process.cwd(), 'public', 'images', 'banners', b.file);
  if (!fs.existsSync(targetPath)) {
    fs.writeFileSync(targetPath, createSvgImage(b.title, b.sub, '#64ffda'));
    console.log(`Generated ${targetPath}`);
  }
}

const ogCover = path.join(process.cwd(), 'public', 'images', 'og-cover.jpg');
if (!fs.existsSync(ogCover)) {
  fs.writeFileSync(ogCover, createSvgImage('ArmorTherm Thermal Insulation', 'Global Direct Export & Custom Manufacturing', '#ff5722'));
  console.log(`Generated ${ogCover}`);
}

console.log('All static placeholder assets ready!');
