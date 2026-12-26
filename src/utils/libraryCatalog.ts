import type { DesignItem, Difficulty } from '../types';

export const LIBRARY_CATEGORIES: string[] = [
  'Animals',
  'Birds',
  'Cartoon Characters',
  'Anime Characters',
  'Fantasy Characters',
  'Superheroes',
  'Princesses',
  'Dolls',
  'Dinosaurs',
  'Dragons',
  'Flowers',
  'Fruits',
  'Vegetables',
  'Nature',
  'Mountains',
  'Forests',
  'Mandala Art',
  'Rangoli Designs',
  'Indian Traditional Art',
  'Religious & Devotional',
  'Festival Designs',
  'Cars',
  'Bikes',
  'Trucks',
  'Aeroplanes',
  'Trains',
  'Houses',
  'Buildings',
  'Fashion Designs',
  'Dresses',
  'Jewellery',
  'Mehndi Designs',
  'Alphabet Letters',
  'Numbers',
  'Names',
  'Birthday Designs',
  'Love & Hearts',
  'Food & Drinks',
  'Space & Planets',
  'Robots',
  'Underwater Creatures',
  'Abstract Art',
  'Geometric Patterns',
  '3D Drawings',
  'Easy Colouring Pages',
  'Advanced Colouring Pages',
];

export const TOTAL_TARGET_CATALOG_SIZE = 900000;

function wrapSvg(body: string, size = 800): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <rect x="0" y="0" width="${size}" height="${size}" fill="#FFFFFF"/>
  <rect x="12" y="12" width="${size - 24}" height="${size - 24}" fill="none" stroke="#0F172A" stroke-width="4" rx="16"/>
  <g stroke="#0F172A" stroke-linecap="round" stroke-linejoin="round" fill="#FFFFFF">
    ${body}
  </g>
</svg>`;
}

/**
 * Generates an intricate radial Mandala or Rangoli SVG with perfectly enclosed petals and rings.
 */
export function generateMandalaSvg(petals = 12, rings = 4, seed = 1): string {
  const cx = 400;
  const cy = 400;
  const parts: string[] = [];
  const step = 360 / petals;

  // Outer ornamental frame ring
  parts.push(`<circle cx="${cx}" cy="${cy}" r="335" stroke-width="5"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="312" stroke-width="3"/>`);

  // Outer scalloped ring
  for (let i = 0; i < petals; i++) {
    const a = i * step + (seed % 2 === 0 ? step / 2 : 0);
    parts.push(`<g transform="translate(${cx},${cy}) rotate(${a})">
      <path d="M-28,-308 C-20,-355 20,-355 28,-308 Z" stroke-width="3.5"/>
      <circle cx="0" cy="-326" r="8" stroke-width="2.5"/>
    </g>`);
  }

  // Concentric petal layers
  for (let r = rings; r >= 1; r--) {
    const outerR = 52 + r * 62;
    const innerR = Math.max(24, outerR - 62);
    const widthFactor = 20 + r * 9 + (seed % 3) * 4;
    const offset = r % 2 === 0 ? step / 2 : 0;

    parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" stroke-width="3.5"/>`);

    for (let i = 0; i < petals; i++) {
      const a = i * step + offset;
      if ((r + seed) % 3 === 0) {
        parts.push(`<g transform="translate(${cx},${cy}) rotate(${a})">
          <path d="M0,-${innerR} L${widthFactor * 0.7},-${(innerR + outerR) / 2} L0,-${outerR} L-${widthFactor * 0.7},-${(innerR + outerR) / 2} Z" stroke-width="3.5"/>
          <circle cx="0" cy="-${(innerR + outerR) / 2}" r="${Math.max(8, (outerR - innerR) * 0.2)}" stroke-width="2.5"/>
        </g>`);
      } else {
        parts.push(`<g transform="translate(${cx},${cy}) rotate(${a})">
          <path d="M0,-${innerR} C${widthFactor},-${innerR + 18} ${widthFactor},-${outerR - 14} 0,-${outerR} C-${widthFactor},-${outerR - 14} -${widthFactor},-${innerR + 18} 0,-${innerR} Z" stroke-width="3.5"/>
          <path d="M0,-${innerR + 12} C${widthFactor * 0.42},-${innerR + 24} ${widthFactor * 0.42},-${outerR - 22} 0,-${outerR - 12} C-${widthFactor * 0.42},-${outerR - 22} -${widthFactor * 0.42},-${innerR + 24} 0,-${innerR + 12} Z" stroke-width="2.5"/>
        </g>`);
      }
    }
  }

  parts.push(`<circle cx="${cx}" cy="${cy}" r="50" stroke-width="4"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="28" stroke-width="3.5"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="11" stroke-width="3"/>`);
  return wrapSvg(parts.join('\n'));
}

function generateGeometricSvg(seed = 1): string {
  const parts: string[] = [];
  const step = 120;
  for (let y = 80; y < 720; y += step) {
    for (let x = 80; x < 720; x += step) {
      const idx = ((x / step) + (y / step) + seed) % 4;
      parts.push(`<rect x="${x}" y="${y}" width="${step}" height="${step}" stroke-width="4"/>`);
      if (idx === 0) {
        parts.push(`<circle cx="${x + step / 2}" cy="${y + step / 2}" r="${step * 0.42}" stroke-width="3.5"/>`);
        parts.push(`<polygon points="${x + step / 2},${y + 18} ${x + step - 18},${y + step / 2} ${x + step / 2},${y + step - 18} ${x + 18},${y + step / 2}" stroke-width="3"/>`);
      } else if (idx === 1) {
        parts.push(`<line x1="${x}" y1="${y}" x2="${x + step}" y2="${y + step}" stroke-width="3.5"/>`);
        parts.push(`<line x1="${x + step}" y1="${y}" x2="${x}" y2="${y + step}" stroke-width="3.5"/>`);
        parts.push(`<circle cx="${x + step / 2}" cy="${y + step / 2}" r="22" stroke-width="3"/>`);
      } else if (idx === 2) {
        parts.push(`<path d="M${x},${y + step} A${step},${step} 0 0,1 ${x + step},${y} L${x + step},${y + step} Z" stroke-width="3.5"/>`);
        parts.push(`<circle cx="${x + 34}" cy="${y + 34}" r="18" stroke-width="3"/>`);
      } else {
        parts.push(`<polygon points="${x + step / 2},${y + 10} ${x + step - 10},${y + step - 10} ${x + 10},${y + step - 10}" stroke-width="3.5"/>`);
        parts.push(`<circle cx="${x + step / 2}" cy="${y + step * 0.65}" r="18" stroke-width="3"/>`);
      }
    }
  }
  return wrapSvg(parts.join('\n'));
}

function generateLotusSvg(): string {
  return wrapSvg(`
    <!-- Water ripples -->
    <ellipse cx="400" cy="600" rx="310" ry="95" stroke-width="4"/>
    <ellipse cx="400" cy="600" rx="230" ry="62" stroke-width="3"/>
    <!-- Lily pads -->
    <path d="M120,610 C80,550 180,500 280,540 L215,580 Z" stroke-width="4"/>
    <path d="M680,610 C720,550 620,500 520,540 L585,580 Z" stroke-width="4"/>
    <!-- Sun halo -->
    <circle cx="400" cy="270" r="190" stroke-width="3"/>
    <!-- Outer lotus petals -->
    <path d="M400,560 C230,540 120,440 130,350 C220,380 310,450 400,560 Z" stroke-width="4.5"/>
    <path d="M400,560 C570,540 680,440 670,350 C580,380 490,450 400,560 Z" stroke-width="4.5"/>
    <path d="M400,560 C220,490 155,330 225,235 C300,295 360,415 400,560 Z" stroke-width="4.5"/>
    <path d="M400,560 C580,490 645,330 575,235 C500,295 440,415 400,560 Z" stroke-width="4.5"/>
    <!-- Inner lotus petals -->
    <path d="M400,560 C290,445 275,275 340,175 C385,265 400,400 400,560 Z" stroke-width="4.5"/>
    <path d="M400,560 C510,445 525,275 460,175 C415,265 400,400 400,560 Z" stroke-width="4.5"/>
    <!-- Center petal -->
    <path d="M400,560 C325,430 330,245 400,130 C470,245 475,430 400,560 Z" stroke-width="5"/>
    <ellipse cx="400" cy="495" rx="58" ry="32" stroke-width="4"/>
    <circle cx="380" cy="495" r="7" stroke-width="2.5"/>
    <circle cx="400" cy="488" r="7" stroke-width="2.5"/>
    <circle cx="420" cy="495" r="7" stroke-width="2.5"/>
    <!-- Decorative corner buds -->
    <circle cx="115" cy="145" r="42" stroke-width="3.5"/>
    <circle cx="115" cy="145" r="20" stroke-width="3"/>
    <circle cx="685" cy="145" r="42" stroke-width="3.5"/>
    <circle cx="685" cy="145" r="20" stroke-width="3"/>
  `);
}

function generateButterflySvg(): string {
  return wrapSvg(`
    <!-- Background flowers -->
    <circle cx="140" cy="650" r="45" stroke-width="3.5"/>
    <circle cx="140" cy="650" r="18" stroke-width="3"/>
    <circle cx="660" cy="650" r="45" stroke-width="3.5"/>
    <circle cx="660" cy="650" r="18" stroke-width="3"/>
    <circle cx="150" cy="150" r="32" stroke-width="3.5"/>
    <circle cx="650" cy="150" r="32" stroke-width="3.5"/>
    <!-- Upper Wings -->
    <path d="M380,360 C270,180 95,165 110,320 C122,425 260,445 380,415 Z" stroke-width="5"/>
    <path d="M420,360 C530,180 705,165 690,320 C678,425 540,445 420,415 Z" stroke-width="5"/>
    <!-- Upper Wing Patterns -->
    <circle cx="210" cy="275" r="56" stroke-width="3.5"/>
    <circle cx="210" cy="275" r="28" stroke-width="3"/>
    <circle cx="590" cy="275" r="56" stroke-width="3.5"/>
    <circle cx="590" cy="275" r="28" stroke-width="3"/>
    <ellipse cx="295" cy="340" rx="45" ry="26" transform="rotate(-18 295 340)" stroke-width="3"/>
    <ellipse cx="505" cy="340" rx="45" ry="26" transform="rotate(18 505 340)" stroke-width="3"/>
    <circle cx="165" cy="370" r="24" stroke-width="3"/>
    <circle cx="635" cy="370" r="24" stroke-width="3"/>
    <!-- Lower Wings -->
    <path d="M380,425 C255,445 145,515 190,615 C235,705 355,610 385,495 Z" stroke-width="5"/>
    <path d="M420,425 C545,445 655,515 610,615 C565,705 445,610 415,495 Z" stroke-width="5"/>
    <circle cx="265" cy="545" r="40" stroke-width="3.5"/>
    <circle cx="265" cy="545" r="18" stroke-width="3"/>
    <circle cx="535" cy="545" r="40" stroke-width="3.5"/>
    <circle cx="535" cy="545" r="18" stroke-width="3"/>
    <!-- Body & Head -->
    <ellipse cx="400" cy="440" rx="28" ry="125" stroke-width="5"/>
    <line x1="373" y1="395" x2="427" y2="395" stroke-width="3"/>
    <line x1="372" y1="440" x2="428" y2="440" stroke-width="3"/>
    <line x1="375" y1="485" x2="425" y2="485" stroke-width="3"/>
    <circle cx="400" cy="290" r="32" stroke-width="5"/>
    <circle cx="388" cy="285" r="6" fill="#0F172A"/>
    <circle cx="412" cy="285" r="6" fill="#0F172A"/>
    <!-- Antennae -->
    <path d="M388,262 C365,210 330,190 315,210" fill="none" stroke-width="4.5"/>
    <circle cx="315" cy="210" r="12" stroke-width="3.5"/>
    <path d="M412,262 C435,210 470,190 485,210" fill="none" stroke-width="4.5"/>
    <circle cx="485" cy="210" r="12" stroke-width="3.5"/>
  `);
}

function generateLionSvg(): string {
  return wrapSvg(`
    <!-- Mane -->
    <path d="M400,115 C455,105 495,150 535,155 C595,165 605,220 635,265 C675,320 640,380 650,435 C660,505 595,535 565,585 C530,645 465,635 400,665 C335,635 270,645 235,585 C205,535 140,505 150,435 C160,380 125,320 165,265 C195,220 205,165 265,155 C305,150 345,105 400,115 Z" stroke-width="5"/>
    <!-- Ears -->
    <circle cx="270" cy="260" r="46" stroke-width="4.5"/>
    <circle cx="270" cy="260" r="24" stroke-width="3.5"/>
    <circle cx="530" cy="260" r="46" stroke-width="4.5"/>
    <circle cx="530" cy="260" r="24" stroke-width="3.5"/>
    <!-- Head -->
    <ellipse cx="400" cy="400" rx="165" ry="155" stroke-width="5"/>
    <!-- Cheeks & Muzzle -->
    <circle cx="345" cy="455" r="52" stroke-width="4"/>
    <circle cx="455" cy="455" r="52" stroke-width="4"/>
    <path d="M360,415 L440,415 L400,455 Z" stroke-width="4.5"/>
    <!-- Eyes -->
    <ellipse cx="335" cy="355" rx="32" ry="38" stroke-width="4"/>
    <circle cx="335" cy="360" r="16" stroke-width="3"/>
    <circle cx="335" cy="362" r="8" fill="#0F172A"/>
    <ellipse cx="465" cy="355" rx="32" ry="38" stroke-width="4"/>
    <circle cx="465" cy="360" r="16" stroke-width="3"/>
    <circle cx="465" cy="362" r="8" fill="#0F172A"/>
    <!-- Eyebrows -->
    <path d="M300,305 C325,288 355,288 372,305" fill="none" stroke-width="4.5"/>
    <path d="M428,305 C445,288 475,288 500,305" fill="none" stroke-width="4.5"/>
    <!-- Crown accent on forehead -->
    <path d="M365,240 L385,205 L400,228 L415,205 L435,240 Z" stroke-width="3.5"/>
    <!-- Chin tuft -->
    <path d="M355,500 C375,540 425,540 445,500 Z" stroke-width="4"/>
    <!-- Leaves -->
    <path d="M90,690 C140,620 210,630 220,710 Z" stroke-width="4"/>
    <path d="M710,690 C660,620 590,630 580,710 Z" stroke-width="4"/>
  `);
}

function generatePeacockSvg(): string {
  const feathers: string[] = [];
  for (let i = -4; i <= 4; i++) {
    const a = i * 22;
    feathers.push(`<g transform="translate(400,455) rotate(${a})">
      <path d="M0,0 C-42,-150 -48,-270 0,-325 C48,-270 42,-150 0,0 Z" stroke-width="4"/>
      <ellipse cx="0" cy="-248" rx="28" ry="42" stroke-width="3.5"/>
      <circle cx="0" cy="-245" r="14" stroke-width="3"/>
    </g>`);
  }
  return wrapSvg(`
    ${feathers.join('\n')}
    <!-- Body -->
    <ellipse cx="400" cy="520" rx="85" ry="130" stroke-width="5"/>
    <!-- Wings -->
    <path d="M325,470 C280,530 295,610 350,625 C345,560 350,510 325,470 Z" stroke-width="4"/>
    <path d="M475,470 C520,530 505,610 450,625 C455,560 450,510 475,470 Z" stroke-width="4"/>
    <!-- Neck & Head -->
    <ellipse cx="400" cy="360" rx="44" ry="85" stroke-width="5"/>
    <circle cx="400" cy="285" r="46" stroke-width="5"/>
    <!-- Crest -->
    <line x1="400" y1="240" x2="375" y2="195" stroke-width="3.5"/>
    <circle cx="375" cy="190" r="9" stroke-width="3"/>
    <line x1="400" y1="240" x2="400" y2="188" stroke-width="3.5"/>
    <circle cx="400" cy="182" r="9" stroke-width="3"/>
    <line x1="400" y1="240" x2="425" y2="195" stroke-width="3.5"/>
    <circle cx="425" cy="190" r="9" stroke-width="3"/>
    <!-- Eyes & Beak -->
    <circle cx="384" cy="278" r="7" fill="#0F172A"/>
    <circle cx="416" cy="278" r="7" fill="#0F172A"/>
    <polygon points="388,295 412,295 400,322" stroke-width="3.5"/>
    <!-- Stand -->
    <rect x="260" y="655" width="280" height="40" rx="18" stroke-width="4.5"/>
  `);
}

function generateSportsCarSvg(): string {
  return wrapSvg(`
    <!-- Sky & Sun -->
    <rect x="30" y="30" width="740" height="490" stroke-width="3"/>
    <circle cx="635" cy="145" r="65" stroke-width="4"/>
    <path d="M120,175 C120,140 165,120 195,140 C225,120 270,140 270,175 Z" stroke-width="3.5"/>
    <!-- Road -->
    <rect x="30" y="520" width="740" height="250" stroke-width="4"/>
    <rect x="90" y="640" width="120" height="24" rx="6" stroke-width="3"/>
    <rect x="340" y="640" width="120" height="24" rx="6" stroke-width="3"/>
    <rect x="590" y="640" width="120" height="24" rx="6" stroke-width="3"/>
    <!-- Distant hills -->
    <path d="M30,520 Q180,350 360,520 Z" stroke-width="4"/>
    <path d="M300,520 Q520,310 770,520 Z" stroke-width="4"/>
    <!-- Car Body -->
    <path d="M95,500 L125,415 L260,390 L370,310 L565,310 L655,395 L710,435 L700,505 L95,505 Z" stroke-width="5"/>
    <!-- Cabin Windows -->
    <path d="M295,390 L380,330 L470,330 L470,390 Z" stroke-width="4"/>
    <path d="M485,330 L555,330 L620,390 L485,390 Z" stroke-width="4"/>
    <!-- Racing stripe -->
    <rect x="260" y="425" width="320" height="24" stroke-width="3"/>
    <!-- Headlight & Taillight -->
    <path d="M118,430 L175,430 L165,455 L110,455 Z" stroke-width="3.5"/>
    <path d="M660,425 L705,438 L695,460 L655,450 Z" stroke-width="3.5"/>
    <!-- Door handle -->
    <rect x="425" y="405" width="36" height="10" rx="5" stroke-width="3"/>
    <!-- Spoiler -->
    <path d="M645,395 L685,345 L715,345 L680,405 Z" stroke-width="4"/>
    <!-- Wheels -->
    <circle cx="220" cy="510" r="68" stroke-width="6"/>
    <circle cx="220" cy="510" r="44" stroke-width="4"/>
    <circle cx="220" cy="510" r="16" stroke-width="3.5"/>
    <circle cx="585" cy="510" r="68" stroke-width="6"/>
    <circle cx="585" cy="510" r="44" stroke-width="4"/>
    <circle cx="585" cy="510" r="16" stroke-width="3.5"/>
  `);
}

function generateSpaceRocketSvg(): string {
  return wrapSvg(`
    <!-- Planets -->
    <circle cx="155" cy="180" r="78" stroke-width="4.5"/>
    <ellipse cx="155" cy="180" rx="125" ry="26" transform="rotate(-18 155 180)" stroke-width="4"/>
    <circle cx="655" cy="600" r="90" stroke-width="4.5"/>
    <circle cx="630" cy="570" r="18" stroke-width="3"/>
    <circle cx="680" cy="615" r="22" stroke-width="3"/>
    <circle cx="635" cy="640" r="12" stroke-width="3"/>
    <!-- Stars -->
    <polygon points="620,110 634,148 674,148 642,172 654,210 620,186 586,210 598,172 566,148 606,148" stroke-width="3.5"/>
    <polygon points="145,580 155,610 185,610 160,628 170,658 145,640 120,658 130,628 105,610 135,610" stroke-width="3.5"/>
    <!-- Flame -->
    <path d="M350,565 C330,635 370,680 400,725 C430,680 470,635 450,565 Z" stroke-width="4.5"/>
    <path d="M372,565 C365,610 385,640 400,668 C415,640 435,610 428,565 Z" stroke-width="3.5"/>
    <!-- Fins -->
    <path d="M315,435 L220,550 L315,535 Z" stroke-width="4.5"/>
    <path d="M485,435 L580,550 L485,535 Z" stroke-width="4.5"/>
    <!-- Rocket Body -->
    <path d="M400,115 C325,215 305,355 315,545 L485,545 C495,355 475,215 400,115 Z" stroke-width="5"/>
    <!-- Nose cone divider -->
    <path d="M332,250 Q400,280 468,250" fill="none" stroke-width="4"/>
    <!-- Base band -->
    <rect x="315" y="510" width="170" height="35" stroke-width="4"/>
    <rect x="335" y="545" width="130" height="22" stroke-width="4"/>
    <!-- Portholes -->
    <circle cx="400" cy="355" r="46" stroke-width="4.5"/>
    <circle cx="400" cy="355" r="30" stroke-width="3.5"/>
    <circle cx="400" cy="450" r="30" stroke-width="4"/>
    <circle cx="400" cy="450" r="17" stroke-width="3"/>
  `);
}

function generateRobotSvg(): string {
  return wrapSvg(`
    <!-- Antenna -->
    <line x1="400" y1="165" x2="400" y2="105" stroke-width="6"/>
    <circle cx="400" cy="88" r="26" stroke-width="4.5"/>
    <!-- Head -->
    <rect x="255" y="165" width="290" height="175" rx="34" stroke-width="5"/>
    <rect x="225" y="218" width="30" height="70" rx="10" stroke-width="4"/>
    <rect x="545" y="218" width="30" height="70" rx="10" stroke-width="4"/>
    <!-- Visor & Eyes -->
    <rect x="290" y="205" width="220" height="65" rx="18" stroke-width="4"/>
    <circle cx="348" cy="237" r="20" stroke-width="4"/>
    <circle cx="452" cy="237" r="20" stroke-width="4"/>
    <!-- Mouth grill -->
    <rect x="330" y="286" width="140" height="34" rx="8" stroke-width="3.5"/>
    <line x1="365" y1="286" x2="365" y2="320" stroke-width="3"/>
    <line x1="400" y1="286" x2="400" y2="320" stroke-width="3"/>
    <line x1="435" y1="286" x2="435" y2="320" stroke-width="3"/>
    <!-- Neck -->
    <rect x="360" y="340" width="80" height="36" stroke-width="4"/>
    <!-- Torso -->
    <rect x="235" y="376" width="330" height="230" rx="28" stroke-width="5"/>
    <!-- Control panel -->
    <rect x="285" y="420" width="230" height="140" rx="18" stroke-width="4"/>
    <circle cx="340" cy="465" r="22" stroke-width="3.5"/>
    <circle cx="400" cy="465" r="22" stroke-width="3.5"/>
    <circle cx="460" cy="465" r="22" stroke-width="3.5"/>
    <rect x="315" y="510" width="170" height="28" rx="8" stroke-width="3.5"/>
    <!-- Arms -->
    <rect x="135" y="395" width="100" height="46" rx="18" stroke-width="4.5"/>
    <rect x="135" y="441" width="52" height="115" rx="18" stroke-width="4.5"/>
    <circle cx="161" cy="576" r="28" stroke-width="4"/>
    <rect x="565" y="395" width="100" height="46" rx="18" stroke-width="4.5"/>
    <rect x="613" y="441" width="52" height="115" rx="18" stroke-width="4.5"/>
    <circle cx="639" cy="576" r="28" stroke-width="4"/>
    <!-- Legs -->
    <rect x="285" y="606" width="85" height="95" rx="14" stroke-width="4.5"/>
    <rect x="430" y="606" width="85" height="95" rx="14" stroke-width="4.5"/>
    <rect x="255" y="695" width="130" height="45" rx="18" stroke-width="4.5"/>
    <rect x="415" y="695" width="130" height="45" rx="18" stroke-width="4.5"/>
  `);
}

function generateDinosaurSvg(): string {
  return wrapSvg(`
    <!-- Volcano & Ground -->
    <rect x="30" y="625" width="740" height="145" stroke-width="4"/>
    <path d="M510,625 L595,355 L685,355 L770,625 Z" stroke-width="4"/>
    <path d="M580,355 C570,295 620,275 640,315 C660,260 725,280 715,345 Z" stroke-width="3.5"/>
    <circle cx="145" cy="145" r="55" stroke-width="4"/>
    <!-- Tail & Body -->
    <path d="M120,560 C170,565 245,525 275,455 C300,395 365,335 455,345 C525,355 565,425 535,515 C515,575 435,610 340,610 C250,610 155,605 120,560 Z" stroke-width="5"/>
    <!-- Belly patch -->
    <path d="M350,475 C425,470 495,500 500,565 C430,605 350,595 335,545 Z" stroke-width="4"/>
    <!-- Back plates -->
    <polygon points="275,435 260,375 315,395" stroke-width="4"/>
    <polygon points="325,380 330,315 385,345" stroke-width="4"/>
    <polygon points="395,340 420,280 465,335" stroke-width="4"/>
    <!-- Neck & Head -->
    <path d="M415,350 C435,245 415,175 355,155 C285,130 220,165 225,235 C228,285 280,295 335,278 C365,310 365,355 365,380 Z" stroke-width="5"/>
    <!-- Eye & Smile -->
    <circle cx="305" cy="200" r="24" stroke-width="4"/>
    <circle cx="305" cy="200" r="10" fill="#0F172A"/>
    <path d="M235,242 C265,260 300,260 320,245" fill="none" stroke-width="4"/>
    <!-- Legs -->
    <rect x="315" y="575" width="70" height="80" rx="20" stroke-width="4.5"/>
    <rect x="435" y="570" width="70" height="85" rx="20" stroke-width="4.5"/>
    <!-- Spots -->
    <circle cx="315" cy="485" r="18" stroke-width="3"/>
    <circle cx="465" cy="425" r="22" stroke-width="3"/>
    <circle cx="240" cy="535" r="15" stroke-width="3"/>
  `);
}

function generateCastleHouseSvg(): string {
  return wrapSvg(`
    <!-- Clouds & Sun -->
    <circle cx="645" cy="145" r="56" stroke-width="4"/>
    <path d="M100,175 C100,135 145,115 178,138 C205,112 255,130 255,175 Z" stroke-width="3.5"/>
    <!-- Ground -->
    <rect x="30" y="610" width="740" height="160" stroke-width="4"/>
    <path d="M350,610 L450,610 L515,770 L285,770 Z" stroke-width="4"/>
    <!-- Main Castle Walls -->
    <rect x="200" y="370" width="400" height="240" stroke-width="5"/>
    <!-- Left Tower -->
    <rect x="120" y="290" width="105" height="320" stroke-width="5"/>
    <polygon points="105,290 172,155 240,290" stroke-width="5"/>
    <line x1="172" y1="155" x2="172" y2="95" stroke-width="4"/>
    <polygon points="172,95 225,115 172,135" stroke-width="3.5"/>
    <!-- Right Tower -->
    <rect x="575" y="290" width="105" height="320" stroke-width="5"/>
    <polygon points="560,290 627,155 695,290" stroke-width="5"/>
    <line x1="627" y1="155" x2="627" y2="95" stroke-width="4"/>
    <polygon points="627,95 680,115 627,135" stroke-width="3.5"/>
    <!-- Center Spire -->
    <rect x="320" y="255" width="160" height="115" stroke-width="5"/>
    <polygon points="300,255 400,105 500,255" stroke-width="5"/>
    <!-- Gate -->
    <path d="M340,610 L340,490 A60,60 0 0,1 460,490 L460,610 Z" stroke-width="5"/>
    <line x1="400" y1="430" x2="400" y2="610" stroke-width="3.5"/>
    <!-- Windows -->
    <rect x="150" y="340" width="44" height="65" rx="22" stroke-width="4"/>
    <rect x="606" y="340" width="44" height="65" rx="22" stroke-width="4"/>
    <circle cx="400" cy="312" r="28" stroke-width="4"/>
    <rect x="255" y="425" width="48" height="68" rx="10" stroke-width="4"/>
    <rect x="497" y="425" width="48" height="68" rx="10" stroke-width="4"/>
    <!-- Bushes -->
    <circle cx="95" cy="590" r="45" stroke-width="4"/>
    <circle cx="705" cy="590" r="45" stroke-width="4"/>
  `);
}

function generateHeartMosaicSvg(): string {
  return wrapSvg(`
    <!-- Outer rays -->
    <path d="M400,680 C160,520 85,365 100,245 C115,120 265,80 375,180 C385,190 392,202 400,214 C408,202 415,190 425,180 C535,80 685,120 700,245 C715,365 640,520 400,680 Z" stroke-width="6"/>
    <!-- Concentric nested hearts -->
    <path d="M400,600 C220,475 155,360 168,265 C180,175 290,145 375,220 C388,232 395,245 400,255 C405,245 412,232 425,220 C510,145 620,175 632,265 C645,360 580,475 400,600 Z" stroke-width="4.5"/>
    <path d="M400,515 C280,425 235,345 245,285 C255,225 325,205 385,260 C392,268 397,278 400,285 C403,278 408,268 415,260 C475,205 545,225 555,285 C565,345 520,425 400,515 Z" stroke-width="4"/>
    <!-- Radial mosaic lines -->
    <line x1="400" y1="214" x2="400" y2="680" stroke-width="4"/>
    <line x1="120" y1="335" x2="680" y2="335" stroke-width="4"/>
    <line x1="205" y1="150" x2="555" y2="545" stroke-width="3.5"/>
    <line x1="595" y1="150" x2="245" y2="545" stroke-width="3.5"/>
    <!-- Center medallion -->
    <circle cx="400" cy="365" r="52" stroke-width="4.5"/>
    <circle cx="400" cy="365" r="24" stroke-width="3.5"/>
    <!-- Corner hearts -->
    <circle cx="110" cy="670" r="35" stroke-width="3.5"/>
    <circle cx="690" cy="670" r="35" stroke-width="3.5"/>
    <circle cx="110" cy="110" r="28" stroke-width="3.5"/>
    <circle cx="690" cy="110" r="28" stroke-width="3.5"/>
  `);
}

function generateBirthdayCakeSvg(): string {
  return wrapSvg(`
    <!-- Bunting -->
    <polygon points="80,50 180,50 130,135" stroke-width="3.5"/>
    <polygon points="220,50 320,50 270,135" stroke-width="3.5"/>
    <polygon points="480,50 580,50 530,135" stroke-width="3.5"/>
    <polygon points="620,50 720,50 670,135" stroke-width="3.5"/>
    <!-- Plate -->
    <ellipse cx="400" cy="665" rx="285" ry="48" stroke-width="5"/>
    <!-- Bottom Tier -->
    <rect x="165" y="485" width="470" height="175" rx="18" stroke-width="5"/>
    <path d="M165,535 Q215,575 265,535 T365,535 T465,535 T565,535 T635,535" fill="none" stroke-width="4"/>
    <circle cx="235" cy="610" r="18" stroke-width="3.5"/>
    <circle cx="315" cy="610" r="18" stroke-width="3.5"/>
    <circle cx="400" cy="610" r="18" stroke-width="3.5"/>
    <circle cx="485" cy="610" r="18" stroke-width="3.5"/>
    <circle cx="565" cy="610" r="18" stroke-width="3.5"/>
    <!-- Middle Tier -->
    <rect x="225" y="345" width="350" height="140" rx="18" stroke-width="5"/>
    <path d="M225,390 Q270,425 315,390 T405,390 T495,390 T575,390" fill="none" stroke-width="4"/>
    <!-- Top Tier -->
    <rect x="295" y="235" width="210" height="110" rx="16" stroke-width="5"/>
    <!-- Candles -->
    <rect x="330" y="155" width="24" height="80" rx="6" stroke-width="4"/>
    <path d="M342,105 C322,130 326,155 342,155 C358,155 362,130 342,105 Z" stroke-width="3.5"/>
    <rect x="388" y="140" width="24" height="95" rx="6" stroke-width="4"/>
    <path d="M400,90 C380,115 384,140 400,140 C416,140 420,115 400,90 Z" stroke-width="3.5"/>
    <rect x="446" y="155" width="24" height="80" rx="6" stroke-width="4"/>
    <path d="M458,105 C438,130 442,155 458,155 C474,155 478,130 458,105 Z" stroke-width="3.5"/>
    <!-- Balloons -->
    <ellipse cx="115" cy="295" rx="52" ry="68" stroke-width="4"/>
    <line x1="115" y1="363" x2="115" y2="520" stroke-width="3"/>
    <ellipse cx="685" cy="295" rx="52" ry="68" stroke-width="4"/>
    <line x1="685" y1="363" x2="685" y2="520" stroke-width="3"/>
  `);
}

function generateOceanFishSvg(): string {
  return wrapSvg(`
    <!-- Bubbles -->
    <circle cx="155" cy="185" r="32" stroke-width="4"/>
    <circle cx="215" cy="125" r="18" stroke-width="3.5"/>
    <circle cx="115" cy="255" r="16" stroke-width="3.5"/>
    <circle cx="645" cy="165" r="28" stroke-width="4"/>
    <!-- Seaweed -->
    <path d="M120,765 C80,680 155,610 115,520 C165,580 175,680 160,765 Z" stroke-width="4"/>
    <path d="M680,765 C720,670 640,600 690,505 C630,575 615,675 635,765 Z" stroke-width="4"/>
    <!-- Coral sand -->
    <path d="M30,685 Q240,635 420,685 T770,685 L770,770 L30,770 Z" stroke-width="4"/>
    <!-- Tail -->
    <path d="M515,400 L690,260 C650,355 650,445 690,540 Z" stroke-width="5"/>
    <!-- Top & Bottom Fins -->
    <path d="M285,295 C325,180 465,175 505,315 Z" stroke-width="4.5"/>
    <path d="M315,505 C355,605 465,610 495,485 Z" stroke-width="4.5"/>
    <!-- Body -->
    <ellipse cx="365" cy="400" rx="195" ry="125" stroke-width="5"/>
    <!-- Stripes -->
    <path d="M280,295 Q310,400 280,505" fill="none" stroke-width="5"/>
    <path d="M350,275 Q385,400 350,525" fill="none" stroke-width="5"/>
    <path d="M430,285 Q460,400 430,515" fill="none" stroke-width="5"/>
    <!-- Eye & Smile -->
    <circle cx="235" cy="365" r="32" stroke-width="4"/>
    <circle cx="228" cy="365" r="14" fill="#0F172A"/>
    <path d="M175,418 C195,435 218,435 232,422" fill="none" stroke-width="4"/>
    <!-- Side Fin -->
    <path d="M335,410 C385,380 425,415 395,465 C355,460 335,435 335,410 Z" stroke-width="4"/>
  `);
}

function generateMountainSceneSvg(): string {
  return wrapSvg(`
    <!-- Sun & Rays -->
    <circle cx="400" cy="230" r="88" stroke-width="5"/>
    <path d="M30,30 L770,30 L770,485 L30,485 Z" stroke-width="3"/>
    <!-- Clouds -->
    <path d="M105,195 C105,155 150,135 182,158 C210,132 260,150 260,195 Z" stroke-width="4"/>
    <path d="M545,175 C545,135 590,115 622,138 C650,112 700,130 700,175 Z" stroke-width="4"/>
    <!-- Mountains -->
    <polygon points="30,520 225,255 425,520" stroke-width="5"/>
    <polygon points="175,322 225,255 275,322 248,308 225,332 202,308" stroke-width="4"/>
    <polygon points="345,520 575,215 770,520" stroke-width="5"/>
    <polygon points="512,300 575,215 632,300 598,284 575,310 546,284" stroke-width="4"/>
    <!-- Lake & Hills -->
    <rect x="30" y="520" width="740" height="250" stroke-width="4"/>
    <path d="M30,520 Q180,455 340,520 Z" stroke-width="4"/>
    <path d="M460,520 Q620,450 770,520 Z" stroke-width="4"/>
    <!-- Winding river -->
    <path d="M365,520 C310,590 485,620 390,770 L530,770 C600,630 410,585 450,520 Z" stroke-width="4.5"/>
    <!-- Pine trees -->
    <polygon points="115,635 155,535 195,635" stroke-width="4"/>
    <rect x="145" y="635" width="20" height="35" stroke-width="3.5"/>
    <polygon points="625,655 675,540 725,655" stroke-width="4"/>
    <rect x="665" y="655" width="20" height="40" stroke-width="3.5"/>
  `);
}

function generateCrownSvg(): string {
  return wrapSvg(`
    <!-- Decorative backdrop wreath -->
    <circle cx="400" cy="400" r="315" stroke-width="4"/>
    <circle cx="400" cy="400" r="285" stroke-width="3"/>
    <!-- Crown body -->
    <path d="M165,530 L130,275 L270,385 L400,195 L530,385 L670,275 L635,530 Z" stroke-width="6"/>
    <!-- Base band -->
    <rect x="165" y="505" width="470" height="75" rx="18" stroke-width="5"/>
    <!-- Jewels on points -->
    <circle cx="130" cy="255" r="26" stroke-width="4.5"/>
    <circle cx="400" cy="175" r="32" stroke-width="4.5"/>
    <circle cx="670" cy="255" r="26" stroke-width="4.5"/>
    <!-- Center gems -->
    <polygon points="400,320 448,405 400,475 352,405" stroke-width="4.5"/>
    <circle cx="255" cy="435" r="28" stroke-width="4"/>
    <circle cx="545" cy="435" r="28" stroke-width="4"/>
    <!-- Band gems -->
    <circle cx="245" cy="542" r="18" stroke-width="3.5"/>
    <circle cx="322" cy="542" r="18" stroke-width="3.5"/>
    <circle cx="400" cy="542" r="22" stroke-width="4"/>
    <circle cx="478" cy="542" r="18" stroke-width="3.5"/>
    <circle cx="555" cy="542" r="18" stroke-width="3.5"/>
  `);
}

function generateDiyaFestivalSvg(): string {
  return wrapSvg(`
    <!-- Decorative Rangoli Halo -->
    <circle cx="400" cy="360" r="250" stroke-width="3.5"/>
    <circle cx="400" cy="360" r="215" stroke-width="3"/>
    <!-- Flame outer & inner -->
    <path d="M400,145 C315,245 315,355 400,395 C485,355 485,245 400,145 Z" stroke-width="5"/>
    <path d="M400,225 C358,285 358,348 400,378 C442,348 442,285 400,225 Z" stroke-width="4"/>
    <!-- Diya bowl -->
    <path d="M135,445 Q400,365 665,445 C635,610 530,660 400,660 C270,660 165,610 135,445 Z" stroke-width="6"/>
    <!-- Inner lip -->
    <ellipse cx="400" cy="445" rx="225" ry="42" stroke-width="4.5"/>
    <!-- Ornamental scallops -->
    <path d="M180,505 Q235,575 290,505 T400,505 T510,505 T620,505" fill="none" stroke-width="4"/>
    <circle cx="290" cy="585" r="22" stroke-width="3.5"/>
    <circle cx="400" cy="605" r="26" stroke-width="3.5"/>
    <circle cx="510" cy="585" r="22" stroke-width="3.5"/>
  `);
}

function generateTrainSvg(): string {
  return wrapSvg(`
    <!-- Track -->
    <rect x="30" y="640" width="740" height="32" stroke-width="4"/>
    <!-- Smoke puffs -->
    <circle cx="235" cy="185" r="46" stroke-width="4"/>
    <circle cx="325" cy="145" r="56" stroke-width="4"/>
    <circle cx="445" cy="135" r="44" stroke-width="4"/>
    <!-- Chimney -->
    <rect x="195" y="245" width="78" height="120" rx="8" stroke-width="5"/>
    <rect x="175" y="235" width="118" height="32" rx="10" stroke-width="4.5"/>
    <!-- Boiler -->
    <rect x="145" y="365" width="320" height="190" rx="22" stroke-width="5"/>
    <rect x="180" y="405" width="60" height="110" stroke-width="3.5"/>
    <rect x="280" y="405" width="60" height="110" stroke-width="3.5"/>
    <rect x="380" y="405" width="60" height="110" stroke-width="3.5"/>
    <!-- Cabin -->
    <rect x="465" y="265" width="215" height="290" rx="16" stroke-width="5"/>
    <rect x="445" y="235" width="255" height="34" rx="12" stroke-width="4.5"/>
    <rect x="510" y="305" width="125" height="115" rx="14" stroke-width="4.5"/>
    <!-- Cowcatcher -->
    <polygon points="145,555 75,638 145,638" stroke-width="4.5"/>
    <!-- Wheels -->
    <circle cx="220" cy="595" r="52" stroke-width="5"/>
    <circle cx="220" cy="595" r="24" stroke-width="3.5"/>
    <circle cx="370" cy="595" r="52" stroke-width="5"/>
    <circle cx="370" cy="595" r="24" stroke-width="3.5"/>
    <circle cx="565" cy="580" r="68" stroke-width="5"/>
    <circle cx="565" cy="580" r="34" stroke-width="4"/>
  `);
}

function generateFruitBowlSvg(): string {
  return wrapSvg(`
    <!-- Table -->
    <rect x="30" y="610" width="740" height="160" stroke-width="4"/>
    <!-- Fruits inside bowl -->
    <circle cx="290" cy="360" r="88" stroke-width="5"/>
    <path d="M290,272 Q305,220 345,235 Q335,270 290,272 Z" stroke-width="4"/>
    <circle cx="500" cy="370" r="82" stroke-width="5"/>
    <path d="M405,305 C385,205 465,160 515,215 C540,245 535,295 495,315 Z" stroke-width="4.5"/>
    <circle cx="400" cy="405" r="78" stroke-width="5"/>
    <circle cx="400" cy="405" r="14" stroke-width="3"/>
    <!-- Bowl -->
    <path d="M135,445 L665,445 C635,585 525,625 400,625 C275,625 165,585 135,445 Z" stroke-width="6"/>
    <rect x="195" y="480" width="410" height="44" rx="14" stroke-width="3.5"/>
    <path d="M275,625 L525,625 L555,665 L245,665 Z" stroke-width="5"/>
  `);
}

function generateAlphabetCardSvg(letter = 'A'): string {
  return wrapSvg(`
    <circle cx="400" cy="400" r="300" stroke-width="4.5"/>
    <circle cx="400" cy="400" r="260" stroke-width="3.5"/>
    <text x="400" y="510" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="360" font-weight="800" fill="#FFFFFF" stroke="#0F172A" stroke-width="10">${letter}</text>
    <circle cx="150" cy="150" r="38" stroke-width="4"/>
    <circle cx="650" cy="150" r="38" stroke-width="4"/>
    <circle cx="150" cy="650" r="38" stroke-width="4"/>
    <circle cx="650" cy="650" r="38" stroke-width="4"/>
  `);
}

function generateMehndiHandSvg(): string {
  return wrapSvg(`
    <!-- Decorative Wrist Cuff -->
    <rect x="275" y="615" width="250" height="115" rx="22" stroke-width="5"/>
    <line x1="275" y1="655" x2="525" y2="655" stroke-width="3.5"/>
    <line x1="275" y1="690" x2="525" y2="690" stroke-width="3.5"/>
    <!-- Palm -->
    <path d="M275,615 C235,515 245,425 275,375 L215,355 C175,345 155,305 180,275 C205,250 245,280 278,325 L278,195 C278,155 322,155 325,195 L325,310 L345,145 C348,102 396,102 398,145 L398,305 L425,135 C430,92 478,96 476,140 L468,315 L510,185 C522,148 564,162 554,198 L518,370 C545,435 555,525 525,615 Z" stroke-width="5"/>
    <!-- Center Palm Mandala -->
    <circle cx="400" cy="465" r="78" stroke-width="4"/>
    <circle cx="400" cy="465" r="46" stroke-width="3.5"/>
    <circle cx="400" cy="465" r="20" stroke-width="3"/>
    <!-- Finger Mehndi Dots & Bands -->
    <rect x="282" y="218" width="40" height="26" rx="8" stroke-width="3"/>
    <rect x="348" y="185" width="46" height="26" rx="8" stroke-width="3"/>
    <rect x="424" y="180" width="46" height="26" rx="8" stroke-width="3"/>
    <rect x="502" y="232" width="42" height="24" rx="8" stroke-width="3"/>
  `);
}

export const STARTER_DESIGNS: DesignItem[] = [
  {
    id: 'royal-lotus-mandala',
    title: 'Royal Lotus Mandala',
    category: 'Mandala Art',
    difficulty: 'Advanced',
    regionCount: 68,
    trending: true,
    addedAt: '2026-12-20',
    svgContent: generateMandalaSvg(12, 4, 1),
    source: 'builtin',
  },
  {
    id: 'blooming-sacred-lotus',
    title: 'Blooming Sacred Lotus',
    category: 'Flowers',
    difficulty: 'Medium',
    regionCount: 28,
    trending: true,
    isNew: true,
    addedAt: '2026-12-24',
    svgContent: generateLotusSvg(),
    source: 'builtin',
  },
  {
    id: 'majestic-peacock',
    title: 'Majestic Peacock Plumage',
    category: 'Birds',
    difficulty: 'Advanced',
    regionCount: 52,
    trending: true,
    addedAt: '2026-12-22',
    svgContent: generatePeacockSvg(),
    source: 'builtin',
  },
  {
    id: 'garden-butterfly',
    title: 'Symphony Butterfly',
    category: 'Nature',
    difficulty: 'Medium',
    regionCount: 34,
    trending: true,
    isNew: true,
    addedAt: '2026-12-25',
    svgContent: generateButterflySvg(),
    source: 'builtin',
  },
  {
    id: 'sunny-lion-cub',
    title: 'Forest King Lion',
    category: 'Animals',
    difficulty: 'Easy',
    regionCount: 26,
    trending: true,
    addedAt: '2026-12-19',
    svgContent: generateLionSvg(),
    source: 'builtin',
  },
  {
    id: 'diwali-diya-glow',
    title: 'Festive Diya Rangoli',
    category: 'Festival Designs',
    difficulty: 'Medium',
    regionCount: 22,
    trending: true,
    isNew: true,
    addedAt: '2026-12-26',
    svgContent: generateDiyaFestivalSvg(),
    source: 'builtin',
  },
  {
    id: 'turbo-sports-coupe',
    title: 'Turbo Sports Coupe',
    category: 'Cars',
    difficulty: 'Medium',
    regionCount: 24,
    addedAt: '2026-12-18',
    svgContent: generateSportsCarSvg(),
    source: 'builtin',
  },
  {
    id: 'galactic-rocket',
    title: 'Galactic Star Rocket',
    category: 'Space & Planets',
    difficulty: 'Easy',
    regionCount: 20,
    isNew: true,
    addedAt: '2026-12-23',
    svgContent: generateSpaceRocketSvg(),
    source: 'builtin',
  },
  {
    id: 'friendly-studio-bot',
    title: 'Orbit Helper Robot',
    category: 'Robots',
    difficulty: 'Easy',
    regionCount: 30,
    addedAt: '2026-12-16',
    svgContent: generateRobotSvg(),
    source: 'builtin',
  },
  {
    id: 'friendly-brontosaurus',
    title: 'Volcano Valley Dino',
    category: 'Dinosaurs',
    difficulty: 'Easy',
    regionCount: 22,
    addedAt: '2026-12-17',
    svgContent: generateDinosaurSvg(),
    source: 'builtin',
  },
  {
    id: 'storybook-castle',
    title: 'Royal Fairytale Castle',
    category: 'Buildings',
    difficulty: 'Medium',
    regionCount: 32,
    addedAt: '2026-12-15',
    svgContent: generateCastleHouseSvg(),
    source: 'builtin',
  },
  {
    id: 'heart-mosaic-bloom',
    title: 'Stained Glass Heart',
    category: 'Love & Hearts',
    difficulty: 'Medium',
    regionCount: 28,
    addedAt: '2026-12-21',
    svgContent: generateHeartMosaicSvg(),
    source: 'builtin',
  },
  {
    id: 'celebration-cake',
    title: 'Three-Tier Birthday Cake',
    category: 'Birthday Designs',
    difficulty: 'Easy',
    regionCount: 26,
    addedAt: '2026-12-14',
    svgContent: generateBirthdayCakeSvg(),
    source: 'builtin',
  },
  {
    id: 'coral-reef-fish',
    title: 'Coral Reef Angelfish',
    category: 'Underwater Creatures',
    difficulty: 'Easy',
    regionCount: 18,
    addedAt: '2026-12-13',
    svgContent: generateOceanFishSvg(),
    source: 'builtin',
  },
  {
    id: 'alpine-sunrise-peaks',
    title: 'Alpine Sunrise Peaks',
    category: 'Mountains',
    difficulty: 'Medium',
    regionCount: 19,
    addedAt: '2026-12-12',
    svgContent: generateMountainSceneSvg(),
    source: 'builtin',
  },
  {
    id: 'royal-tiara-crown',
    title: 'Princess Jewel Crown',
    category: 'Princesses',
    difficulty: 'Medium',
    regionCount: 24,
    addedAt: '2026-12-11',
    svgContent: generateCrownSvg(),
    source: 'builtin',
  },
  {
    id: 'bridal-mehndi-palm',
    title: 'Traditional Mehndi Palm',
    category: 'Mehndi Designs',
    difficulty: 'Advanced',
    regionCount: 34,
    addedAt: '2026-12-24',
    svgContent: generateMehndiHandSvg(),
    source: 'builtin',
  },
  {
    id: 'rangoli-star-mandala',
    title: 'Geometric Star Rangoli',
    category: 'Rangoli Designs',
    difficulty: 'Advanced',
    regionCount: 64,
    trending: true,
    addedAt: '2026-12-22',
    svgContent: generateMandalaSvg(16, 4, 3),
    source: 'builtin',
  },
  {
    id: 'bauhaus-grid-tiles',
    title: 'Modern Mosaic Tiles',
    category: 'Geometric Patterns',
    difficulty: 'Medium',
    regionCount: 48,
    addedAt: '2026-12-10',
    svgContent: generateGeometricSvg(2),
    source: 'builtin',
  },
  {
    id: 'express-steam-train',
    title: 'Highland Express Train',
    category: 'Trains',
    difficulty: 'Medium',
    regionCount: 24,
    addedAt: '2026-12-09',
    svgContent: generateTrainSvg(),
    source: 'builtin',
  },
  {
    id: 'orchard-fruit-bowl',
    title: 'Summer Fruit Harvest',
    category: 'Fruits',
    difficulty: 'Easy',
    regionCount: 18,
    addedAt: '2026-12-08',
    svgContent: generateFruitBowlSvg(),
    source: 'builtin',
  },
  {
    id: 'indian-floral-chakra',
    title: 'Jaipur Floral Chakra',
    category: 'Indian Traditional Art',
    difficulty: 'Advanced',
    regionCount: 56,
    isNew: true,
    addedAt: '2026-12-25',
    svgContent: generateMandalaSvg(8, 5, 2),
    source: 'builtin',
  },
  {
    id: 'alphabet-art-a',
    title: 'Ornamental Letter A',
    category: 'Alphabet Letters',
    difficulty: 'Easy',
    regionCount: 14,
    addedAt: '2026-12-07',
    svgContent: generateAlphabetCardSvg('A'),
    source: 'builtin',
  },
  {
    id: 'number-art-7',
    title: 'Lucky Number 7 Medallion',
    category: 'Numbers',
    difficulty: 'Easy',
    regionCount: 14,
    addedAt: '2026-12-06',
    svgContent: generateAlphabetCardSvg('7'),
    source: 'builtin',
  },
];

/**
 * Generates an on-demand procedural design variant for categories or page depths
 * beyond the curated starter collection, enabling scalable lazy pagination.
 */
export function generateProceduralDesign(category: string, index: number): DesignItem {
  const seed = Math.abs(category.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + index * 17);
  const difficulty: Difficulty = index % 3 === 0 ? 'Easy' : index % 3 === 1 ? 'Medium' : 'Advanced';
  const petals = 6 + (seed % 11);
  const rings = difficulty === 'Easy' ? 2 : difficulty === 'Medium' ? 3 : 4;
  const svgContent =
    seed % 2 === 0
      ? generateMandalaSvg(petals, rings, seed)
      : generateGeometricSvg(seed);

  return {
    id: `gen-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index}`,
    title: `${category} Study #${index + 1}`,
    category,
    difficulty,
    regionCount: petals * rings + 10,
    addedAt: '2026-12-01',
    svgContent,
    source: 'procedural',
  };
}

export interface LibraryQuery {
  search?: string;
  category?: string;
  difficulty?: Difficulty | 'All';
  tab?: 'all' | 'trending' | 'recent' | 'favourites';
  favourites?: string[];
  customDesigns?: DesignItem[];
  page?: number;
  pageSize?: number;
}

export interface LibraryResult {
  items: DesignItem[];
  totalMatched: number;
  hasMore: boolean;
}

/**
 * Filters, sorts, and lazily paginates the colouring library.
 * Keeps memory usage tiny while allowing infinite expansion across all 46 categories.
 */
export function queryLibraryDesigns(query: LibraryQuery): LibraryResult {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, Math.min(48, query.pageSize ?? 12));
  const search = (query.search ?? '').trim().toLowerCase();
  const category = query.category && query.category !== 'All' ? query.category : null;
  const difficulty = query.difficulty && query.difficulty !== 'All' ? query.difficulty : null;
  const favSet = new Set(query.favourites ?? []);

  let pool: DesignItem[] = [...(query.customDesigns ?? []), ...STARTER_DESIGNS];

  // If browsing a specific category with few starter designs, append procedural studies cleanly
  if (category && query.tab !== 'favourites') {
    const existingCount = pool.filter((d) => d.category === category).length;
    if (existingCount < 6) {
      for (let i = 0; i < 6 - existingCount; i++) {
        pool.push(generateProceduralDesign(category, i));
      }
    }
  }

  let filtered = pool.filter((item) => {
    if (query.tab === 'favourites' && !favSet.has(item.id)) return false;
    if (query.tab === 'trending' && !item.trending) return false;
    if (category && item.category !== category) return false;
    if (difficulty && item.difficulty !== difficulty) return false;
    if (search) {
      const hay = `${item.title} ${item.category} ${item.difficulty}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  if (query.tab === 'recent') {
    filtered = [...filtered].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }

  const totalMatched = filtered.length;
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  // If user is on All tab with no search filter, allow loading more procedural pages on demand
  const canExpand = query.tab === 'all' && !search && items.length < pageSize;
  if (canExpand && start + items.length < 120) {
    const needed = pageSize - items.length;
    for (let i = 0; i < needed; i++) {
      const cat = category ?? LIBRARY_CATEGORIES[(start + items.length + i) % LIBRARY_CATEGORIES.length];
      items.push(generateProceduralDesign(cat, start + i + 10));
    }
  }

  return {
    items,
    totalMatched,
    hasMore: start + pageSize < totalMatched || (query.tab === 'all' && !search && start + pageSize < 120),
  };
}
