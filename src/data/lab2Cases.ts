export type Lab2Difficulty = 'beginner' | 'expert';
export type Lab2PrepMethod = 'koh' | 'fresh';
export type Lab2CaseId =
  | 'tinea_versicolor'
  | 'dermatophytosis'
  | 'vaginal_candidiasis'
  | 'fungal_keratitis';

export type Lab2DebrisKind =
  | 'air_bubble'
  | 'oil_droplet'
  | 'lint_fiber'
  | 'epithelial_cell';

export interface Lab2CaseDefinition {
  id: Lab2CaseId;
  caseCode: string;
  allowedDifficulties: Lab2Difficulty[];
  patientHistory: string;
  clinicalPresentation: string;
  specimenSubmitted: string;
  fullVignette: string;
  requiredPrep: Lab2PrepMethod;
  wrongPrepExplanationEn: string;
  wrongPrepExplanationTh: string;
  caseHintTh: string;
  morphologyTargetLabelEn: string;
  morphologyHintEn: string;
  morphologyHintTh: string;
  diagnosisOption: string;
  pearlEn: string;
  pearlTh: string;
  targetCount: number;
}

export const LAB2_DIAGNOSIS_OPTIONS: readonly string[] = [
  'Tinea versicolor (Malassezia — spaghetti and meatballs: budding yeast clusters & short hyphae)',
  'Dermatophytosis (Dermatophyte — arthroconidia & branching septate hyphae)',
  'Vaginal candidiasis (Candida — budding yeast & pseudohyphae)',
  'Fungal keratitis (Filamentous fungus — fragmented hyphae with septation)',
] as const;

export const LAB2_CASES: Lab2CaseDefinition[] = [
  {
    id: 'tinea_versicolor',
    caseCode: 'CASE-201',
    allowedDifficulties: ['beginner', 'expert'],
    patientHistory: '22-year-old athlete in a humid tropical climate',
    clinicalPresentation:
      'Asymptomatic, hypopigmented, finely scaling coalescing macules over the upper chest and back.',
    specimenSubmitted: 'Skin scraping',
    fullVignette:
      'A 22-year-old athlete in a humid tropical climate presents with asymptomatic, hypopigmented, finely scaling coalescing macules over the upper chest and back. Specimen submitted: Skin scraping.',
    requiredPrep: 'koh',
    wrongPrepExplanationEn:
      'Skin scrapings are packed with dense keratinized squamous cells. Use 10% KOH Preparation to digest keratin and clear the slide!',
    wrongPrepExplanationTh:
      'ตัวอย่างขูดผิวหนังมีเซลล์เคราตินหนาแน่น ต้องใช้ 10% KOH เพื่อย่อยสลายเซลล์ผิวหนังให้เห็นเชื้อราชัดเจน',
    caseHintTh:
      'นักกีฬาในเขตร้อนชื้น มีผื่นด่างสีจางและขุยละเอียดที่หน้าอกและแผ่นหลัง ส่งตรวจด้วยตัวอย่างขูดผิวหนัง (Skin scraping) → ควรเลือก 10% KOH Prep',
    morphologyTargetLabelEn: 'Budding yeast clusters & short curved hyphae',
    morphologyHintEn:
      'Look for classic "spaghetti and meatballs": tight grape-like clusters of round budding yeast cells beside short, stubby curved hyphae.',
    morphologyHintTh:
      'มองหาลักษณะ "spaghetti and meatballs": กลุ่มเซลล์ยีสต์ทรงกลมแตกหน่ออยู่รวมกันเป็นพวง คู่กับสายราสั้นๆ โค้งงอ',
    diagnosisOption: LAB2_DIAGNOSIS_OPTIONS[0],
    pearlEn:
      '10% KOH dissolves skin keratin without harming fungal chitin walls, revealing Malassezia\'s classic "spaghetti and meatballs" morphology.',
    pearlTh:
      '10% KOH ช่วยย่อยเคราตินของผิวหนังโดยไม่ทำลายผนังเซลล์เชื้อรา ทำให้เห็นลักษณะ spaghetti and meatballs ของเชื้อ Malassezia ได้ชัดเจน',
    targetCount: 4,
  },
  {
    id: 'dermatophytosis',
    caseCode: 'CASE-202',
    allowedDifficulties: ['beginner', 'expert'],
    patientHistory: '34-year-old gardener',
    clinicalPresentation:
      'Intensely pruritic, annular, erythematous plaque on the forearm featuring a raised, scaly advancing border and central clearing.',
    specimenSubmitted: 'Skin scraping from the active border',
    fullVignette:
      'A 34-year-old gardener presents with an intensely pruritic, annular, erythematous plaque on the forearm featuring a raised, scaly advancing border and central clearing. Specimen submitted: Skin scraping from the active border.',
    requiredPrep: 'koh',
    wrongPrepExplanationEn:
      'Keratinized skin scrapings from a scaly plaque require 10% KOH Preparation to dissolve host keratinocytes and expose fungal hyphae.',
    wrongPrepExplanationTh:
      'ตัวอย่างขูดผิวหนังจากขอบผื่นมีขุย ต้องใช้ 10% KOH เพื่อย่อยเซลล์ผิวหนังและเผยสายราที่มีผนังกั้น',
    caseHintTh:
      'คนทำสวนมีผื่นวงแหวนคันมาก ขอบนูนมีขุยและตรงกลางจางลง ขูดตัวอย่างจากขอบผื่น (Skin scraping) → ต้องใช้ 10% KOH Prep',
    morphologyTargetLabelEn: 'Branching septate hyphae & arthroconidia',
    morphologyHintEn:
      'Spot uniform, refractile branching hyphae divided by crisp septa cross-walls, with chains of barrel-shaped arthroconidia.',
    morphologyHintTh:
      'มองหาสายราแตกแขนงที่มีผนังกั้น (septate hyphae) ชัดเจน และสายราที่แตกตัวเป็นปล้องสี่เหลี่ยม/ถังเบียร์ (arthroconidia)',
    diagnosisOption: LAB2_DIAGNOSIS_OPTIONS[1],
    pearlEn:
      'Sampling the scaly advancing border and clearing with 10% KOH yields the highest density of dermatophyte septate hyphae and arthroconidia.',
    pearlTh:
      'การขูดบริเวณขอบผื่นที่กำลังลุกลามและย่อยด้วย 10% KOH จะพบสายราที่มีผนังกั้นและ arthroconidia ของเชื้อกลากได้มากที่สุด',
    targetCount: 4,
  },
  {
    id: 'vaginal_candidiasis',
    caseCode: 'CASE-203',
    allowedDifficulties: ['beginner', 'expert'],
    patientHistory: '28-year-old woman recently treated with broad-spectrum antibiotics',
    clinicalPresentation:
      'Acute vulvovaginal pruritus, burning, and thick white cottage-cheese-like vaginal discharge.',
    specimenSubmitted: 'Vaginal discharge swab',
    fullVignette:
      'A 28-year-old woman recently treated with broad-spectrum antibiotics presents with acute vulvovaginal pruritus, burning, and thick white cottage-cheese-like vaginal discharge. Specimen submitted: Vaginal discharge swab.',
    requiredPrep: 'fresh',
    wrongPrepExplanationEn:
      'This moist mucosal vaginal swab does not need caustic keratin clearing — use Fresh Preparation (0.9% Normal Saline Wet Mount) to inspect delicate budding yeasts and pseudohyphae!',
    wrongPrepExplanationTh:
      'ตัวอย่างตกขาวจากเยื่อเมือกไม่ต้องย่อยเคราตินแรงๆ ใช้ Fresh Preparation (0.9% Normal Saline) เพื่อตรวจดูเซลล์ยีสต์และ pseudohyphae ได้ทันทีโดยไม่ทำลายเซลล์',
    caseHintTh:
      'หญิงอายุ 28 ปี หลังใช้ยาปฏิชีวนะ มีอาการคันและตกขาวสีขาวข้นคล้ายคราบนม ส่งตรวจ Vaginal discharge swab → เลือก Fresh Prep (0.9% Normal Saline)',
    morphologyTargetLabelEn: 'Oval budding yeast & pinched pseudohyphae',
    morphologyHintEn:
      'Identify oval budding yeast cells (blastoconidia) and elongated sausage-like pseudohyphae with pinched constrictions at junctions.',
    morphologyHintTh:
      'มองหาเซลล์ยีสต์รูปไข่กำลังแตกหน่อ (budding yeast) และสายราเทียมที่คอดกิ่วตามรอยต่อคล้ายไส้กรอก (pseudohyphae)',
    diagnosisOption: LAB2_DIAGNOSIS_OPTIONS[2],
    pearlEn:
      '0.9% Normal Saline wet mount preserves delicate mucosal wet specimens without heating, letting Candida budding yeasts and pinched pseudohyphae stand out clearly.',
    pearlTh:
      'การตรวจแบบ Fresh Prep ด้วย 0.9% Normal Saline ไม่ต้องลนไฟ ช่วยรักษาสภาพเซลล์และทำให้เห็นยีสต์แตกหน่อกับ pseudohyphae ของ Candida ได้ชัดเจน',
    targetCount: 4,
  },
  {
    id: 'fungal_keratitis',
    caseCode: 'CASE-204',
    allowedDifficulties: ['expert'],
    patientHistory: '41-year-old agricultural worker, 4 days after minor corneal trauma from plant debris',
    clinicalPresentation:
      'Severe ocular pain, photophobia, redness, and a feathery-edged corneal stromal infiltrate.',
    specimenSubmitted: 'Corneal scraping',
    fullVignette:
      'A 41-year-old agricultural worker presents with severe ocular pain, photophobia, redness, and a feathery-edged corneal stromal infiltrate 4 days after minor corneal trauma from plant debris. Specimen submitted: Corneal scraping.',
    requiredPrep: 'koh',
    wrongPrepExplanationEn:
      'Dense corneal epithelial & stromal tissue scrapings require 10% KOH Preparation to digest host cells and reveal hyaline fungal hyphae rapidly.',
    wrongPrepExplanationTh:
      'ตัวอย่างขูดกระจกตามีเซลล์เนื้อเยื่อกระจกตาหนาแน่น ต้องใช้ 10% KOH เพื่อย่อยเซลล์เจ้าบ้านและเผยสายราที่มีผนังกั้น',
    caseHintTh:
      'เกษตรกรมีอาการปวดตามาก แพ้แสง ตาแดง และแผลกระจกตาขอบฟุ้งคล้ายขนนกหลังเศษพืชเข้าตา ส่งตรวจ Corneal scraping → ใช้ 10% KOH Prep',
    morphologyTargetLabelEn: 'Fragmented hyphae with septation',
    morphologyHintEn:
      'Scan carefully for refractile, fragmented hyphal segments with crisp internal septa (cross-walls) standing out from corneal tissue.',
    morphologyHintTh:
      'สังเกตชิ้นส่วนสายราที่แตกหัก (fragmented hyphae) ซึ่งมีผนังกั้นภายในชัดเจน (septation) แตกต่างจากเส้นใยเนื้อเยื่อ',
    diagnosisOption: LAB2_DIAGNOSIS_OPTIONS[3],
    pearlEn:
      'Rapid 10% KOH direct microscopy of corneal scrapings is a critical emergency bench test for post-trauma filamentous fungal keratitis.',
    pearlTh:
      'การตรวจ 10% KOH จากตัวอย่างขูดกระจกตาเป็นการตรวจด่วนที่สำคัญมากในการวินิจฉัยโรคกระจกตาอักเสบจากเชื้อราสายหลังอุบัติเหตุจากเศษพืช',
    targetCount: 4,
  },
];

export const LAB2_DEBRIS_INFO: Record<
  Lab2DebrisKind,
  { name: string; en: string; th: string }
> = {
  air_bubble: {
    name: 'Air Bubble',
    en: 'Air bubble — thick dark refractive ring with an empty bright center, not a yeast cell!',
    th: 'ฟองอากาศ (Air bubble) — ขอบดำหนาหักเหแสงแรงและตรงกลางกลวง ไม่ใช่เซลล์เชื้อรา',
  },
  oil_droplet: {
    name: 'Oil Droplet',
    en: 'Oil droplet — smooth glossy refractile lipid globule with no budding or cell wall.',
    th: 'หยดน้ำมัน (Oil droplet) — ทรงกลมมันวาว ไม่มีผนังเซลล์และไม่มีการแตกหน่อ',
  },
  lint_fiber: {
    name: 'Lint / Cotton Fiber',
    en: 'Lint fiber — flat, twisted, frayed clothing/cotton ribbon lacking septa or uniform fungal walls.',
    th: 'เส้นใยผ้า/สำลี (Lint fiber) — แบน บิดเป็นเกลียว ปลายรุ่ย และไม่มีผนังกั้น (septa)',
  },
  epithelial_cell: {
    name: 'Squamous Epithelial Cell',
    en: 'Squamous epithelial cell — flat polygonal host cell with a small central nucleus.',
    th: 'เซลล์เยื่อบุผิว (Squamous epithelial cell) — แผ่นแบนรูปหลายเหลี่ยม มีนิวเคลียสเล็กๆ ตรงกลาง',
  },
};

export const LAB2_STEP_HINTS_TH = {
  prepSelect:
    'ขั้นตอนที่ 1: อ่านข้อมูลผู้ป่วยและชนิดสิ่งส่งตรวจ (Specimen) เพื่อเลือกระหว่าง 10% KOH (สำหรับขูดผิวหนัง/กระจกตา) หรือ 0.9% Normal Saline (สำหรับตกขาว/เยื่อเมือก)',
  kohDrop:
    'ขั้นตอนที่ 2A: กดปุ่ม (หรือคีย์ 1) เพื่อหยดน้ำยา 10% KOH ลงบนสไลด์เพื่อเริ่มย่อยสลายเซลล์ผิวหนัง',
  kohWarm:
    'ขั้นตอนที่ 2B: กดค้างปุ่ม Warm Gently (หรือคีย์ 2 / Space) ให้อุณหภูมิอยู่ในช่วงสีเขียว 50–70°C เพื่อเร่งการย่อยเคราติน ระวังอย่าให้เกิน 80°C!',
  freshDrop:
    'ขั้นตอนที่ 2A: กดปุ่ม (หรือคีย์ 1) เพื่อหยดน้ำเกลือ 0.9% Normal Saline ลงบนตัวอย่างตกขาว',
  freshCoverslip:
    'ขั้นตอนที่ 2B: กดปุ่ม (หรือคีย์ 2) เพื่อวางกระจกปิดสไลด์ (Coverslip) อย่างเบามือโดยไม่ต้องให้ความร้อน',
  contrast:
    'ขั้นตอนที่ 2C: เลื่อนแถบ Contrast เพื่อปรับแสงคอนเดนเซอร์ให้ผนังเซลล์เชื้อราที่โปร่งแสงเห็นขอบชัดเจนขึ้น',
  spotFungi:
    'ขั้นตอนที่ 3: คลิกเลือกโครงสร้างเชื้อราแท้ให้ครบทุกจุด ระวังอย่าคลิกสิ่งปลอมปน (ฟองอากาศ หยดน้ำมัน เส้นใยผ้า เซลล์เยื่อบุผิว)',
  finalQuiz:
    'ขั้นตอนสุดท้าย: เชื่อมโยงอาการผู้ป่วย ชนิดสิ่งส่งตรวจ วิธีเตรียมสไลด์ และลักษณะเชื้อราที่พบ เพื่อเลือกคำวินิจฉัยที่ถูกต้อง',
};

export function getLab2CasesForDifficulty(difficulty: Lab2Difficulty): Lab2CaseDefinition[] {
  return LAB2_CASES.filter((c) => c.allowedDifficulties.includes(difficulty));
}

export function pickRandomLab2Case(
  difficulty: Lab2Difficulty,
  excludeId?: Lab2CaseId | null
): Lab2CaseDefinition {
  const pool = getLab2CasesForDifficulty(difficulty);
  const filtered =
    excludeId && pool.length > 1 ? pool.filter((c) => c.id !== excludeId) : pool;
  return filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
}

export function pickNextLab2Case(
  difficulty: Lab2Difficulty,
  completedIds: ReadonlySet<Lab2CaseId>,
  excludeId?: Lab2CaseId | null
): Lab2CaseDefinition {
  const pool = getLab2CasesForDifficulty(difficulty);
  const remaining = pool.filter((c) => !completedIds.has(c.id));
  if (remaining.length > 0) {
    return remaining[Math.floor(Math.random() * remaining.length)] || remaining[0];
  }
  return pickRandomLab2Case(difficulty, excludeId);
}
