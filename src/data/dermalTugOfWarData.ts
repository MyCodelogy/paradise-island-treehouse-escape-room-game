export interface SkinLayerDef {
  id: 'sebum' | 'corneum' | 'epidermis' | 'basale' | 'basement';
  label: string;
  labelTh: string;
  depthRange: string;
  minUm: number;
  maxUm: number;
  /** Normalized vertical band [y0, y1] in 0..1 of the playfield canvas */
  y0: number;
  y1: number;
  bgHex: string;
  borderHex: string;
  accentHex: string;
}

export const SKIN_LAYERS: SkinLayerDef[] = [
  {
    id: 'sebum',
    label: 'Surface Sebum & Ducts',
    labelTh: 'ชั้นไขมันผิวหนังและท่อต่อมไขมัน',
    depthRange: '0–5 µm',
    minUm: 0,
    maxUm: 5,
    y0: 0.0,
    y1: 0.17,
    bgHex: '#fde4b8',
    borderHex: '#e3b56c',
    accentHex: '#f4c869',
  },
  {
    id: 'corneum',
    label: 'Stratum Corneum',
    labelTh: 'ชั้นหนังกำพร้าชั้นนอกสุด (ขี้ไคล)',
    depthRange: '5–30 µm',
    minUm: 5,
    maxUm: 30,
    y0: 0.17,
    y1: 0.36,
    bgHex: '#f6cfa9',
    borderHex: '#d79e72',
    accentHex: '#e8b384',
  },
  {
    id: 'epidermis',
    label: 'Keratinized Epidermis (Granulosum / Spinosum)',
    labelTh: 'ชั้นหนังกำพร้าที่มีเคราติน (Granulosum / Spinosum)',
    depthRange: '30–100 µm',
    minUm: 30,
    maxUm: 100,
    y0: 0.36,
    y1: 0.65,
    bgHex: '#efb3a4',
    borderHex: '#c98074',
    accentHex: '#df9889',
  },
  {
    id: 'basale',
    label: 'Stratum Basale (Melanocytes)',
    labelTh: 'ชั้นฐาน (มีเซลล์สร้างเม็ดสี Melanocytes)',
    depthRange: '100–170 µm',
    minUm: 100,
    maxUm: 170,
    y0: 0.65,
    y1: 0.85,
    bgHex: '#df949a',
    borderHex: '#b36672',
    accentHex: '#c97a86',
  },
  {
    id: 'basement',
    label: 'Basement Membrane (Serum Transferrin Barrier)',
    labelTh: 'ชั้นเยื่อฐาน (เกราะ Serum Transferrin)',
    depthRange: '>170 µm',
    minUm: 170,
    maxUm: 200,
    y0: 0.85,
    y1: 1.0,
    bgHex: '#9a6aa4',
    borderHex: '#5e3d78',
    accentHex: '#48dce8',
  },
];

export interface BioCardFact {
  id: string;
  tag: string;
  en: string;
  th: string;
}

export const BIO_CARD_FACTS: BioCardFact[] = [
  {
    id: 'mal_lipase',
    tag: 'Malassezia Lipase',
    en: 'Malassezia thrives in lipid-rich sebum (0–30 µm) using lipase to break down skin oils.',
    th: 'เชื้อ Malassezia เจริญได้ดีในชั้นไขมันผิวหนัง (0–30 µm) โดยใช้เอนไซม์ lipase ย่อยไขมัน',
  },
  {
    id: 'mal_azelaic',
    tag: 'Azelaic Acid',
    en: 'Azelaic acid from Malassezia alters melanocyte pigment signaling in Stratum Basale.',
    th: 'กรด Azelaic จาก Malassezia รบกวนสัญญาณการสร้างเม็ดสีของ melanocyte ในชั้น Stratum Basale',
  },
  {
    id: 'mal_inflam',
    tag: 'Minimal Inflammation',
    en: 'Tinea versicolor causes minimal classic inflammation because it stays superficial.',
    th: 'โรคเกลื้อน (Tinea versicolor) มักกระตุ้นการอักเสบเพียงเล็กน้อยเพราะเชื้ออยู่ตื้นมาก',
  },
  {
    id: 'derm_keratinase',
    tag: 'Keratinase Invasion',
    en: 'Dermatophytes secrete keratinase to digest keratin downward and spread laterally.',
    th: 'เชื้อกลาก (Dermatophytes) หลั่งเอนไซม์ keratinase ย่อยเคราตินลงลึกและแผ่ขยายออกด้านข้าง',
  },
  {
    id: 'derm_transferrin',
    tag: 'Transferrin Barrier',
    en: 'Serum transferrin at the Basement Membrane sequesters iron, halting dermatophyte hyphae.',
    th: 'โปรตีน Serum transferrin ที่ชั้นเยื่อฐานช่วยจับธาตุเหล็ก ทำให้สายรา Dermatophyte หยุดชะงัก',
  },
  {
    id: 'derm_pmn',
    tag: 'PMN Neutrophils',
    en: 'Invasive dermatophyte hyphae trigger stronger host inflammation and PMN neutrophil defense.',
    th: 'สายรา Dermatophyte ที่รุกรานกระตุ้นการอักเสบและดึงดูดเม็ดเลือดขาว PMN neutrophil มาทำลายเชื้อ',
  },
];

export interface BiologyGuideEntry {
  id: string;
  title: string;
  badge: string;
  color: string;
  en: string[];
  th: string[];
}

export const BIOLOGY_GUIDE_ENTRIES: BiologyGuideEntry[] = [
  {
    id: 'malassezia',
    title: 'Malassezia (Tinea Versicolor)',
    badge: 'Wave 1 • 0–30 µm',
    color: '#fbbf24',
    en: [
      'Preferred Niche: Lipid-rich Surface Sebum & upper Stratum Corneum (0–30 µm).',
      'Mechanism: Secretes lipase to consume sebum lipids and produces azelaic acid, which alters melanocyte pigment signaling in Stratum Basale (causing hypo- or hyperpigmented patches).',
      'Host Response: Causes minimal classic inflammation; emits Lipid Activity Pulses.',
      'Counter: Use Bio-Pulse and [1] Sebum Balance (30 ATP) to stabilize sebum vents and curb lipid surges.',
    ],
    th: [
      'แหล่งที่อยู่: ชั้นไขมันผิวหนัง (Surface Sebum) และชั้นขี้ไคลส่วนบน (0–30 µm) ที่มีไขมันสูง',
      'กลไก: หลั่ง lipase ย่อยไขมันและสร้างกรด azelaic ไปรบกวนการสร้างเม็ดสีของ melanocyte ในชั้น Stratum Basale (เกิดด่างสีจางหรือเข้มของโรคเกลื้อน)',
      'การตอบสนองของร่างกาย: กระตุ้นการอักเสบน้อยมาก และปล่อยคลื่น Lipid Activity Pulses',
      'วิธีรับมือ: ยิง Bio-Pulse และกด [1] Sebum Balance (30 ATP) เพื่อปรับสมดุลต่อมไขมันและลดคลื่นไขมัน',
    ],
  },
  {
    id: 'dermatophytes',
    title: 'Dermatophytes (Dermatophytosis)',
    badge: 'Wave 2 • 5–170 µm',
    color: '#c084fc',
    en: [
      'Preferred Niche: Keratin-rich Stratum Corneum & Keratinized Epidermis (5–170 µm).',
      'Mechanism: Branching hyphae secrete keratinase to digest keratin downward with lateral hyphae spread, emitting Keratin Activity Pulses.',
      'Natural Limit: Hyphae halt at the Basement Membrane due to the Serum Transferrin Barrier (iron restriction).',
      'Host Response & Counter: Triggers stronger host inflammation — dispatch [2] Immune Cells (35 ATP) to send PMN neutrophils against invasive hyphae.',
    ],
    th: [
      'แหล่งที่อยู่: ชั้น Stratum Corneum และ Keratinized Epidermis ที่อุดมด้วยเคราติน (5–170 µm)',
      'กลไก: สายราแตกกิ่งหลั่งเอนไซม์ keratinase ย่อยเคราตินลงด้านล่างและแผ่ขยายออกด้านข้าง พร้อมปล่อย Keratin Activity Pulses',
      'ขีดจำกัดตามธรรมชาติ: สายราจะหยุดที่ชั้นเยื่อฐาน (Basement Membrane) เพราะเกราะ Serum Transferrin จำกัดธาตุเหล็ก',
      'การตอบสนองและวิธีรับมือ: กระตุ้นการอักเสบชัดเจน กด [2] Immune Cells (35 ATP) เพื่อส่งเม็ดเลือดขาว PMN neutrophil เข้าทำลายสายรา',
    ],
  },
  {
    id: 'layers',
    title: 'Skin Layers & Defenses',
    badge: '0 to >170 µm',
    color: '#22d3ee',
    en: [
      '1. Surface Sebum & Ducts (0–5 µm): Sebum vents release lipids; Malassezia colonizes here.',
      '2. Stratum Corneum (5–30 µm): Flattened dead keratin cells forming the outer shield.',
      '3. Keratinized Epidermis (30–100 µm): Granulosum & Spinosum layers targeted by keratinase.',
      '4. Stratum Basale (100–170 µm): Dividing basal cells and pigment-producing melanocytes.',
      '5. Basement Membrane: Serum Transferrin Barrier halts dermatophyte invasion into dermis.',
    ],
    th: [
      '1. Surface Sebum & Ducts (0–5 µm): ปากท่อไขมันที่เชื้อ Malassezia ชอบอาศัย',
      '2. Stratum Corneum (5–30 µm): ชั้นเซลล์เคราตินแบนที่เป็นเกราะป้องกันชั้นนอก',
      '3. Keratinized Epidermis (30–100 µm): ชั้น Granulosum และ Spinosum ที่ถูกเอนไซม์ keratinase ย่อย',
      '4. Stratum Basale (100–170 µm): ชั้นเซลล์ฐานและเซลล์ melanocyte ที่สร้างเม็ดสี',
      '5. Basement Membrane: เกราะ Serum Transferrin หยุดยั้งไม่ให้เชื้อกลากรุกล้ำลงสู่ชั้นหนังแท้',
    ],
  },
];

export interface ComparisonRow {
  dimension: string;
  dimensionTh: string;
  malassezia: string;
  malasseziaTh: string;
  dermatophyte: string;
  dermatophyteTh: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    dimension: 'Preferred Niche',
    dimensionTh: 'แหล่งที่อยู่หลัก',
    malassezia: 'Lipid-rich Surface Sebum & upper Stratum Corneum (0–30 µm)',
    malasseziaTh: 'ชั้นไขมันผิวหนังและชั้นขี้ไคลส่วนบน (0–30 µm)',
    dermatophyte: 'Keratinized Stratum Corneum & Epidermis; halts at Basement Membrane',
    dermatophyteTh: 'ชั้นเคราตินของหนังกำพร้า หยุดที่ชั้นเยื่อฐาน (Basement Membrane)',
  },
  {
    dimension: 'Main Mechanism',
    dimensionTh: 'กลไกสำคัญ',
    malassezia: 'Lipase + azelaic acid alters melanocyte pigment signaling',
    malasseziaTh: 'Lipase + กรด azelaic รบกวนสัญญาณเม็ดสีของ melanocyte',
    dermatophyte: 'Keratinase digests keratin downward with lateral hyphae spread',
    dermatophyteTh: 'Keratinase ย่อยเคราตินลงลึกและแผ่สายราออกด้านข้าง',
  },
  {
    dimension: 'Host Response',
    dimensionTh: 'การตอบสนองของร่างกาย',
    malassezia: 'Minimal classic inflammation; emits Lipid Activity Pulses',
    malasseziaTh: 'กระตุ้นการอักเสบน้อยมาก ปล่อย Lipid Activity Pulses',
    dermatophyte: 'Stronger inflammatory/PMN response; Serum Transferrin barrier',
    dermatophyteTh: 'กระตุ้นการอักเสบและ PMN สูงกว่า ถูกหยุดด้วย Serum Transferrin',
  },
  {
    dimension: 'Wave Special Power',
    dimensionTh: 'พลังพิเศษประจำเวฟ',
    malassezia: '[1] Sebum Balance (30 ATP) — stabilizes vents & curbs lipid surges',
    malasseziaTh: '[1] Sebum Balance (30 ATP) — ปรับสมดุลต่อมไขมันและลดคลื่นไขมัน',
    dermatophyte: '[2] Immune Cells (35 ATP) — dispatches PMN neutrophils vs. hyphae',
    dermatophyteTh: '[2] Immune Cells (35 ATP) — ส่งเม็ดเลือดขาว PMN กำจัดสายรา',
  },
];

export function depthUmFromNormalizedY(ny: number): number {
  const clamped = Math.max(0, Math.min(1, ny));
  for (const layer of SKIN_LAYERS) {
    if (clamped <= layer.y1 || layer.id === 'basement') {
      const t = (clamped - layer.y0) / Math.max(0.001, layer.y1 - layer.y0);
      return Math.round(layer.minUm + t * (layer.maxUm - layer.minUm));
    }
  }
  return 180;
}
