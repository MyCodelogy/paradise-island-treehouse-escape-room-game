export type SubcutaneousDiseaseId =
  | 'hyalohyphomycosis'
  | 'phaeohyphomycosis'
  | 'chromoblastomycosis'
  | 'mycetoma'
  | 'sporotrichosis';

export type Station1BadgeKind =
  | 'hyaline'
  | 'dematiaceous'
  | 'verrucous'
  | 'grains'
  | 'lymphatic'
  | 'fungal'
  | 'bacteria';

export interface Station1Round {
  id: string;
  prompt: string;
  promptTh: string;
  clue: string;
  clueTh: string;
  correctId: string;
  explanation: string;
  explanationTh: string;
  options: Array<{
    id: string;
    label: string;
    sublabel?: string;
    badge: Station1BadgeKind;
  }>;
}

export interface Station2Callout {
  title: string;
  titleTh: string;
  bullets: Array<{
    head: string;
    detail: string;
    detailTh: string;
  }>;
}

export interface Station2Case {
  id: string;
  caseNumber: number;
  title: string;
  titleTh: string;
  patientBadge: string;
  patientSummary: string;
  patientSummaryTh: string;
  // Spoiler-free observational notes shown BEFORE the case is solved
  microscopyNote: string;
  microscopyNoteTh: string;
  cultureNote: string;
  cultureNoteTh: string;
  // Full diagnostic notes revealed ONLY AFTER the case is solved
  solvedMicroscopyNote: string;
  solvedMicroscopyNoteTh: string;
  solvedCultureNote: string;
  solvedCultureNoteTh: string;
  imagePath: string;
  unsolvedImageCaption: string;
  unsolvedImageCaptionTh: string;
  imageCaption: string;
  imageCaptionTh: string;
  callout?: Station2Callout;
  question: string;
  questionTh: string;
  clue: string;
  clueTh: string;
  correctOptionId: string;
  options: Array<{
    id: string;
    label: string;
    sublabel: string;
  }>;
  explanation: string;
  explanationTh: string;
}

export interface SummaryTableRow {
  id: SubcutaneousDiseaseId;
  disease: string;
  diseaseTh: string;
  commonSite: string;
  commonSiteTh: string;
  causative: string;
  causativeTh: string;
  lesion: string;
  lesionTh: string;
  diagnostic: string;
  diagnosticTh: string;
  lymphatic: string;
  lymphaticTh: string;
}

export type SummaryColumnKey = 'causative' | 'lesion' | 'diagnostic' | 'lymphatic';

export interface Station3Slot {
  id: string;
  rowId: SubcutaneousDiseaseId;
  col: SummaryColumnKey;
  answerTileId: string;
  clue: string;
  clueTh: string;
}

export interface Station3Tile {
  id: string;
  label: string;
  labelTh: string;
  category: SummaryColumnKey;
}

export const STATION1_ROUNDS: Station1Round[] = [
  {
    id: 'r1_hyalo',
    prompt: 'Non-pigmented (hyaline) septate hyphae in subcutaneous tissue (e.g., Fusarium spp.) — Lock on & blast the match!',
    promptTh: 'เส้นใยมีผนังกั้นไม่มีเม็ดสี (Hyaline septate hyphae) เช่น Fusarium spp. — ยิงเป้าโรคที่ตรงกัน!',
    clue: 'Hyalo- means clear / glassy (non-pigmented) septate hyphae.',
    clueTh: 'คำว่า Hyalo- แปลว่าใส/ไม่มีเม็ดสี (ตรงข้ามกับสีน้ำตาล)',
    correctId: 'hyalohyphomycosis',
    explanation: 'HIT! Hyalohyphomycosis (Fusarium spp.) shows non-pigmented, hyaline septate hyphae in subcutaneous tissue.',
    explanationTh: 'Hyalohyphomycosis (Fusarium spp.) พบเส้นใยใสไม่มีเม็ดสีมีผนังกั้นในเนื้อเยื่อใต้ผิวหนัง',
    options: [
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Fusarium spp.', badge: 'hyaline' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Curvularia spp.', badge: 'dematiaceous' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Fonsecaea pedrosoi', badge: 'verrucous' },
      { id: 'mycetoma', label: 'Mycetoma', sublabel: 'Sinuses & grains', badge: 'grains' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Sporothrix schenckii', badge: 'lymphatic' },
    ],
  },
  {
    id: 'r1_phaeo',
    prompt: 'Dematiaceous (melanin-pigmented, brown) fungal elements in nodules or ulcers (e.g., Curvularia spp.) — Fire!',
    promptTh: 'พบเส้นใยราสีน้ำตาลมีเม็ดสีเมลานิน (Dematiaceous) ในก้อนหรือแผลใต้ผิวหนัง เช่น Curvularia spp.',
    clue: 'Phaeo- means dark/dusky brown; pigmented hyphae WITHOUT sclerotic bodies.',
    clueTh: 'Phaeo- หมายถึงสีเข้ม/น้ำตาล พบเส้นใยสีน้ำตาลโดยไม่พบ sclerotic bodies',
    correctId: 'phaeohyphomycosis',
    explanation: 'HIT! Phaeohyphomycosis (Curvularia spp.) features dematiaceous (brown pigmented) fungal elements without sclerotic bodies.',
    explanationTh: 'Phaeohyphomycosis (Curvularia spp.) พบเส้นใยสีน้ำตาลมีเม็ดสีเมลานิน โดยไม่พบ sclerotic bodies',
    options: [
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Clear hyaline hyphae', badge: 'hyaline' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Brown pigmented hyphae', badge: 'dematiaceous' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Verrucous plaque', badge: 'verrucous' },
      { id: 'mycetoma', label: 'Mycetoma', sublabel: 'Draining grains', badge: 'grains' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Lymphatic nodules', badge: 'lymphatic' },
    ],
  },
  {
    id: 'r1_chromo',
    prompt: 'Verrucous cauliflower-like lesion + thick-walled sclerotic (Medlar) bodies with muriform septation — Blast it!',
    promptTh: 'รอยโรคขรุขระคล้ายดอกกะหล่ำ (Cauliflower-like) ร่วมกับ Sclerotic (Medlar) bodies ผนังหนาสีน้ำตาล',
    clue: 'Caused by Fonsecaea pedrosoi; muriform "copper-penny" sclerotic bodies are diagnostic.',
    clueTh: 'เกิดจาก Fonsecaea pedrosoi พบเซลล์กลมสีน้ำตาลแบ่งตัวหลายระนาบคล้ายเหรียญทองแดง',
    correctId: 'chromoblastomycosis',
    explanation: 'HIT! Chromoblastomycosis (Fonsecaea pedrosoi) causes verrucous cauliflower-like lesions and muriform sclerotic (Medlar) bodies.',
    explanationTh: 'Chromoblastomycosis (Fonsecaea pedrosoi) เด่นด้วยรอยโรคคล้ายดอกกะหล่ำและ Sclerotic (Medlar) bodies',
    options: [
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Brown hyphae only', badge: 'dematiaceous' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Sclerotic (Medlar) bodies', badge: 'verrucous' },
      { id: 'mycetoma', label: 'Mycetoma', sublabel: 'Sinus tracts & grains', badge: 'grains' },
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Hyaline hyphae', badge: 'hyaline' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Asteroid bodies', badge: 'lymphatic' },
    ],
  },
  {
    id: 'r1_mycetoma_triad',
    prompt: 'Classic triad: painless tumefaction (swelling), draining sinus tracts, and extruded grains — Shoot the match!',
    promptTh: 'ลักษณะเด่น 3 ประการ: บวมโต (Tumefaction), รูเปิดระบายหนอง (Draining sinuses) และเม็ดเกรน (Grains)',
    clue: 'Most commonly affects the lower limbs (foot/ankle) with NO lymphatic spread.',
    clueTh: 'พบบ่อยที่ขาและเท้า และไม่ลุกลามตามท่อน้ำเหลือง',
    correctId: 'mycetoma',
    explanation: 'HIT! Mycetoma presents with tumefaction, draining sinuses, and grains on lower limbs without lymphatic spread.',
    explanationTh: 'Mycetoma มีลักษณะเด่น 3 อย่างคือ บวมโต รูเปิดระบายหนอง และเม็ดเกรน พบบ่อยที่ขาและเท้า',
    options: [
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Lymphatic chain', badge: 'lymphatic' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Cauliflower lesion', badge: 'verrucous' },
      { id: 'mycetoma', label: 'Mycetoma', sublabel: 'Tumefaction + Grains', badge: 'grains' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Brown hyphae', badge: 'dematiaceous' },
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Fusarium spp.', badge: 'hyaline' },
    ],
  },
  {
    id: 'r1_mycetoma_diff',
    prompt: 'Fungal Eumycetoma vs. bacterial Actinomycetoma! Blast the TRUE FUNGAL Eumycetoma pair:',
    promptTh: 'แยก Eumycetoma (เชื้อรา) จาก Actinomycetoma (แบคทีเรีย)! ยิงคู่ที่เป็นเชื้อราแท้:',
    clue: 'Actinomyces is a filamentous bacterium; look for Scedosporium & Exophiala.',
    clueTh: 'Actinomyces เป็นแบคทีเรียสายใยละเอียด ให้เลือกสกุลเชื้อราแท้ (Scedosporium & Exophiala)',
    correctId: 'eumycetoma_pair',
    explanation: 'HIT! Scedosporium spp. & Exophiala jeanselmei cause fungal eumycetoma; Actinomyces causes bacterial actinomycetoma.',
    explanationTh: 'Scedosporium และ Exophiala jeanselmei ก่อโรค Eumycetoma (เชื้อรา) ส่วน Actinomyces ก่อ Actinomycetoma (แบคทีเรีย)',
    options: [
      { id: 'eumycetoma_pair', label: 'Scedosporium & Exophiala', sublabel: 'Fungal Eumycetoma', badge: 'fungal' },
      { id: 'actino_pair', label: 'Actinomyces israelii', sublabel: 'Bacterial Actinomycetoma', badge: 'bacteria' },
      { id: 'nocardia_pair', label: 'Nocardia brasiliensis', sublabel: 'Bacterial Actinomycetoma', badge: 'bacteria' },
      { id: 'staph_pair', label: 'Staphylococcus aureus', sublabel: 'Bacterial Abscess', badge: 'bacteria' },
      { id: 'strep_pair', label: 'Streptococcus pyogenes', sublabel: 'Bacterial Cellulitis', badge: 'bacteria' },
    ],
  },
  {
    id: 'r1_sporo',
    prompt: '"Rose gardener disease": thermally dimorphic fungus spreading along lymphatics + asteroid bodies (Splendore-Hoeppli)!',
    promptTh: 'โรคคนสวนกุหลาบ: ราสองรูป (Thermally dimorphic) ลุกลามตามท่อน้ำเหลือง และพบ Asteroid bodies',
    clue: 'Caused by Sporothrix schenckii after thorn injury; classic ascending lymphatic nodules.',
    clueTh: 'เกิดจาก Sporothrix schenckii หลังถูกหนามตำ ลุกลามเป็นแนวตามท่อน้ำเหลือง',
    correctId: 'sporotrichosis',
    explanation: 'HIT! Sporotrichosis (Sporothrix schenckii) is thermally dimorphic, spreads along lymphatics, and shows asteroid bodies.',
    explanationTh: 'Sporotrichosis (Sporothrix schenckii) เป็นราสองรูป ลุกลามตามท่อน้ำเหลือง และพบ Asteroid bodies',
    options: [
      { id: 'mycetoma', label: 'Mycetoma', sublabel: 'Lower-limb grains', badge: 'grains' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Sporothrix schenckii', badge: 'lymphatic' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Sclerotic bodies', badge: 'verrucous' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Curvularia spp.', badge: 'dematiaceous' },
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Fusarium spp.', badge: 'hyaline' },
    ],
  },
];

export const STATION2_CASES: Station2Case[] = [
  {
    id: 'case_1',
    caseNumber: 1,
    title: 'Case 1: Verrucous Arm Plaque',
    titleTh: 'กรณีที่ 1: รอยโรคขรุขระคล้ายดอกกะหล่ำที่แขน',
    patientBadge: '34M Farmer · Forearm',
    patientSummary:
      'Splinter trauma → slow-growing, warty cauliflower-like forearm plaque.',
    patientSummaryTh:
      'เกษตรกรชาย 34 ปี • เสี้ยนไม้ตำ → รอยโรคขรุขระคล้ายดอกกะหล่ำที่แขน โตช้า',
    microscopyNote:
      'KOH/biopsy: golden-brown, thick-walled round cells dividing in multiple planes (muriform).',
    microscopyNoteTh:
      'KOH/ชิ้นเนื้อ: เซลล์กลมผนังหนาสีน้ำตาลทอง แบ่งตัวหลายระนาบ (muriform)',
    cultureNote:
      'SDA: slow, velvety dark-olive to charcoal-black mold.',
    cultureNoteTh:
      'SDA: ราสายโตช้า ผิวกำมะหยี่สีเขียวมะกอกเข้ม–ดำ',
    solvedMicroscopyNote:
      'KOH/biopsy: golden-brown muriform Sclerotic (Medlar) bodies ("copper pennies").',
    solvedMicroscopyNoteTh:
      'KOH/ชิ้นเนื้อ: Sclerotic (Medlar) bodies สีน้ำตาลทองแบ่งตัวหลายระนาบ',
    solvedCultureNote:
      'SDA: velvety dark-olive dematiaceous mold.',
    solvedCultureNoteTh:
      'SDA: ราสีดำผิวกำมะหยี่',
    imagePath: 'assets/illustrations/r3_sclerotic_bodies.jpg',
    unsolvedImageCaption: 'Case 1 Specimen — Click for 1x View',
    unsolvedImageCaptionTh: 'ภาพตัวอย่างกรณีที่ 1 — คลิกขยาย 1x',
    imageCaption: 'Sclerotic (Medlar) bodies — 1x View',
    imageCaptionTh: 'Sclerotic (Medlar) bodies — คลิกขยาย 1x',
    question: 'Which subcutaneous mycosis matches this presentation?',
    questionTh: 'โรคเชื้อราใต้ผิวหนังชนิดใดตรงกับลักษณะนี้?',
    clue: 'Cauliflower-like plaque + dark-walled "copper-penny" muriform cells.',
    clueTh: 'รอยโรคคล้ายดอกกะหล่ำ + เซลล์สีน้ำตาลแบ่งตัวหลายระนาบคล้ายเหรียญทองแดง',
    correctOptionId: 'chromoblastomycosis',
    options: [
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Fonsecaea pedrosoi' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Curvularia spp.' },
      { id: 'mycetoma', label: 'Eumycetoma', sublabel: 'Scedosporium spp.' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Sporothrix schenckii' },
    ],
    explanation:
      'Chromoblastomycosis (Fonsecaea pedrosoi): cauliflower-like verrucous plaque + muriform sclerotic (Medlar) bodies.',
    explanationTh:
      'Chromoblastomycosis (Fonsecaea pedrosoi): รอยโรคคล้ายดอกกะหล่ำ + Sclerotic (Medlar) bodies',
  },
  {
    id: 'case_2',
    caseNumber: 2,
    title: 'Case 2: Ascending Arm Nodules',
    titleTh: 'กรณีที่ 2: ตุ่มนูนเรียงตามแนวแขน',
    patientBadge: 'Rose Gardener · Wrist & Arm',
    patientSummary:
      'Rose thorn prick (2–3 wk ago) → 4 painless nodules ascending along forearm lymphatics.',
    patientSummaryTh:
      'ถูกหนามกุหลาบตำ (2–3 สัปดาห์) → ตุ่มนูน 4 ก้อนเรียงขึ้นตามท่อน้ำเหลืองที่แขน',
    microscopyNote:
      'Biopsy: central round yeast surrounded by a radiating pink eosinophilic star-like rim.',
    microscopyNoteTh:
      'ชิ้นเนื้อ: ขอบสีชมพูแฉกรูปดาวล้อมรอบเซลล์ยีสต์ตรงกลาง',
    cultureNote:
      'Thermally dimorphic: 25°C flower-like conidia mold; 37°C cigar-shaped budding yeasts.',
    cultureNoteTh:
      'ราสองรูป: 25°C ราสายสปอร์คล้ายกลีบดอกไม้ • 37°C ยีสต์รูปซิการ์',
    solvedMicroscopyNote:
      'Biopsy: Asteroid body (Splendore-Hoeppli eosinophilic halo around central yeast).',
    solvedMicroscopyNoteTh:
      'ชิ้นเนื้อ: Asteroid body (ปรากฏการณ์ Splendore-Hoeppli รอบเซลล์ยีสต์)',
    solvedCultureNote:
      'Sporothrix schenckii (dimorphic): 25°C rosette conidia mold; 37°C cigar-shaped yeasts.',
    solvedCultureNoteTh:
      'Sporothrix schenckii (ราสองรูป): 25°C สปอร์ช่อดอกไม้ • 37°C ยีสต์รูปซิการ์',
    imagePath: 'assets/illustrations/r3_asteroid_body.jpg',
    unsolvedImageCaption: 'Case 2 Specimen — Click for 1x View',
    unsolvedImageCaptionTh: 'ภาพตัวอย่างกรณีที่ 2 — คลิกขยาย 1x',
    imageCaption: 'Asteroid body (Splendore-Hoeppli) · Sporothrix schenckii — 1x View',
    imageCaptionTh: 'Asteroid body (Splendore-Hoeppli) · Sporothrix schenckii — คลิกขยาย 1x',
    callout: {
      title: 'DIMORPHISM: Sporothrix schenckii',
      titleTh: 'ภาวะสองรูป: Sporothrix schenckii',
      bullets: [
        {
          head: '25°C Mold',
          detail: 'Slender hyaline septate hyphae + daisy/rosette conidia.',
          detailTh: 'ราสายใสมีผนังกั้น + สปอร์ช่อคล้ายกลีบดอกไม้',
        },
        {
          head: '37°C Yeast',
          detail: 'Cigar-shaped budding yeasts; eosinophilic asteroid bodies.',
          detailTh: 'ยีสต์รูปซิการ์แตกหน่อ อาจพบ Asteroid bodies',
        },
      ],
    },
    question: 'Identify the diagnosis and route of spread:',
    questionTh: 'ระบุชื่อโรคและแนวการลุกลาม:',
    clue: 'Rose thorn prick + ascending lymphatic nodules + thermally dimorphic fungus.',
    clueTh: 'ถูกหนามกุหลาบตำ + ก้อนเรียงตามท่อน้ำเหลือง + ราสองรูปตามอุณหภูมิ',
    correctOptionId: 'sporotrichosis',
    options: [
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Lymphocutaneous spread' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Local verrucous plaque' },
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Clear septate hyphae' },
      { id: 'mycetoma', label: 'Actinomycetoma', sublabel: 'Bacterial grains' },
    ],
    explanation:
      'Sporotrichosis (Sporothrix schenckii): dimorphic "rose gardener disease" with lymphatic spread & Splendore-Hoeppli asteroid bodies.',
    explanationTh:
      'Sporotrichosis (Sporothrix schenckii): โรคคนสวนกุหลาบ ราสองรูป ลามตามท่อน้ำเหลือง + Asteroid bodies',
  },
  {
    id: 'case_3',
    caseNumber: 3,
    title: 'Case 3: Ankle Nodule & Peach Colony',
    titleTh: 'กรณีที่ 3: ก้อนที่ข้อเท้าและโคโลนีสีพีช',
    patientBadge: 'Adult · Ankle Nodule',
    patientSummary:
      'Minor outdoor trauma → firm localized ankle nodule; no sinus tracts or lymphatic spread.',
    patientSummaryTh:
      'บาดเจ็บเล็กน้อย → ก้อนใต้ผิวหนังเฉพาะที่ข้อเท้า ไม่มีรูหนอง ไม่ลามตามท่อน้ำเหลือง',
    microscopyNote:
      'H&E tissue: clear (non-pigmented), pink-staining septate hyphae branching in dermis.',
    microscopyNoteTh:
      'ชิ้นเนื้อ H&E: เส้นใยใสไม่มีเม็ดสี มีผนังกั้น ติดสีชมพูในชั้นหนังแท้',
    cultureNote:
      'SDA: fast, fluffy light-orange/peach colony; curved canoe-shaped macroconidia.',
    cultureNoteTh:
      'SDA: โคโลนีฟูสีส้มอ่อน/พีชโตเร็ว สปอร์ใหญ่โค้งคล้ายเรือ',
    solvedMicroscopyNote:
      'H&E tissue: non-pigmented (hyaline) septate hyphae in dermis.',
    solvedMicroscopyNoteTh:
      'ชิ้นเนื้อ H&E: เส้นใยใสไม่มีเม็ดสีมีผนังกั้น (Hyaline septate hyphae)',
    solvedCultureNote:
      'SDA: rapid fluffy peach colony + sickle/canoe macroconidia (Fusarium spp.).',
    solvedCultureNoteTh:
      'SDA: โคโลนีฟูสีพีช + สปอร์ใหญ่รูปเรือ (Fusarium spp.)',
    imagePath: 'assets/illustrations/r3_pas_fusarium.jpg',
    unsolvedImageCaption: 'Case 3 Specimen — Click for 1x View',
    unsolvedImageCaptionTh: 'ภาพตัวอย่างกรณีที่ 3 — คลิกขยาย 1x',
    imageCaption: 'PAS Stain: Hyaline Septate Hyphae · Fusarium spp. — 1x View',
    imageCaptionTh: 'ย้อม PAS: เส้นใยใสมีผนังกั้น · Fusarium spp. — คลิกขยาย 1x',
    question: 'Which group is defined by non-pigmented septate hyphae in tissue?',
    questionTh: 'กลุ่มโรคใดนิยามจากการพบเส้นใยใสไม่มีเม็ดสีในเนื้อเยื่อ?',
    clue: 'Clear/pink filaments on H&E = non-pigmented (hyaline), NOT melanin-brown.',
    clueTh: 'เส้นใยใสติดสีชมพูใน H&E = ไม่มีเม็ดสีน้ำตาล (Hyaline)',
    correctOptionId: 'hyalohyphomycosis',
    options: [
      { id: 'hyalohyphomycosis', label: 'Hyalohyphomycosis', sublabel: 'Non-pigmented hyphae' },
      { id: 'phaeohyphomycosis', label: 'Phaeohyphomycosis', sublabel: 'Brown pigmented hyphae' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Muriform pigmented cells' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Thermally dimorphic' },
    ],
    explanation:
      'Hyalohyphomycosis (e.g., Fusarium spp.): non-pigmented hyaline septate hyphae in tissue + fluffy peach colony.',
    explanationTh:
      'Hyalohyphomycosis (เช่น Fusarium spp.): เส้นใยใสมีผนังกั้นในเนื้อเยื่อ + โคโลนีสีพีช',
  },
  {
    id: 'case_4',
    caseNumber: 4,
    title: 'Case 4: Abscess with White-Yellow Grains',
    titleTh: 'กรณีที่ 4: ฝีร่วมกับเม็ดเกรนสีขาว-เหลือง',
    patientBadge: 'Lower-Limb Abscess · Grains',
    patientSummary:
      'Chronic foot/leg tumefaction + draining sinus tracts with white-yellow grains; no lymphatic spread.',
    patientSummaryTh:
      'เท้า/ขาบวมโตเรื้อรัง + รูเปิดระบายหนองพร้อมเม็ดเกรนสีขาว-เหลือง ไม่ลามตามท่อน้ำเหลือง',
    microscopyNote:
      'Grains: broad septate fungal hyphae (wider than bacteria). LCB: erect bundled stalks + ovoid conidia.',
    microscopyNoteTh:
      'เม็ดเกรน: เส้นใยเชื้อราขนาดใหญ่มีผนังกั้น (กว้างกว่าแบคทีเรีย) • LCB: ก้านรวมมัด + สปอร์รูปไข่',
    cultureNote:
      'SDA: white-gray cottony colony; single ovoid conidia + erect bundled conidiophores.',
    cultureNoteTh:
      'SDA: โคโลนีฟูสีขาว–เทา สปอร์รูปไข่เดี่ยว + ก้านชูสปอร์รวมมัด',
    solvedMicroscopyNote:
      'Grains: broad septate fungal hyphae (Eumycetoma, not bacterial Actinomyces). LCB: Graphium synnema.',
    solvedMicroscopyNoteTh:
      'เม็ดเกรน: เส้นใยเชื้อราขนาดใหญ่ (Eumycetoma ไม่ใช่แบคทีเรีย) • LCB: ช่อ Graphium synnema',
    solvedCultureNote:
      'SDA: white-gray cottony colony; Scedosporium conidia + Graphium synnema.',
    solvedCultureNoteTh:
      'SDA: โคโลนีฟูสีขาว–เทา พบสปอร์ Scedosporium + ช่อ Graphium synnema',
    imagePath: 'assets/illustrations/r3_graphium.jpg',
    unsolvedImageCaption: 'Case 4 Specimen — Click for 1x View',
    unsolvedImageCaptionTh: 'ภาพตัวอย่างกรณีที่ 4 — คลิกขยาย 1x',
    imageCaption: 'LCB: Graphium synnema · Scedosporium spp. — 1x View',
    imageCaptionTh: 'LCB: ช่อ Graphium synnema · Scedosporium spp. — คลิกขยาย 1x',
    callout: {
      title: 'FORMS: Scedosporium (Anamorph / Teleomorph)',
      titleTh: 'รูปแบบเชื้อ: Scedosporium (Anamorph / Teleomorph)',
      bullets: [
        {
          head: 'Anamorph (Asexual)',
          detail: 'Scedosporium ovoid conidia & Graphium synnema (bundled stalk).',
          detailTh: 'สปอร์เดี่ยว Scedosporium และช่อก้านรวมมัด Graphium synnema',
        },
        {
          head: 'Teleomorph (Sexual)',
          detail: 'Pseudallescheria boydii (cleistothecia with ascospores).',
          detailTh: 'Pseudallescheria boydii (ถุง cleistothecia บรรจุ ascospores)',
        },
      ],
    },
    question: 'Best diagnosis for this grain-producing abscess?',
    questionTh: 'การวินิจฉัยที่แม่นยำที่สุดสำหรับฝีที่มีเม็ดเกรนนี้?',
    clue: 'Triad (tumefaction + sinuses + white-yellow grains) with BROAD septate fungal hyphae.',
    clueTh: 'บวมโต + รูเปิดระบายหนอง + เม็ดเกรนที่มีเส้นใยเชื้อราขนาดใหญ่มีผนังกั้น',
    correctOptionId: 'eumycetoma',
    options: [
      { id: 'eumycetoma', label: 'Fungal Eumycetoma', sublabel: 'Scedosporium / P. boydii' },
      { id: 'actinomycetoma', label: 'Bacterial Actinomycetoma', sublabel: 'Actinomyces spp.' },
      { id: 'chromoblastomycosis', label: 'Chromoblastomycosis', sublabel: 'Muriform pigmented cells' },
      { id: 'sporotrichosis', label: 'Sporotrichosis', sublabel: 'Lymphatic nodules' },
    ],
    explanation:
      'Fungal Eumycetoma (Scedosporium spp. / teleomorph Pseudallescheria boydii, Graphium synnema): white-yellow grains with broad hyphae.',
    explanationTh:
      'Fungal Eumycetoma (Scedosporium / P. boydii, Graphium synnema): เม็ดเกรนสีขาว-เหลือง เส้นใยเชื้อราขนาดใหญ่',
  },
];

export const SUMMARY_ROWS: SummaryTableRow[] = [
  {
    id: 'hyalohyphomycosis',
    disease: 'Hyalohyphomycosis',
    diseaseTh: 'ไฮยาโลไฮโฟไมโคซิส',
    commonSite: 'Trauma site (e.g., ankle)',
    commonSiteTh: 'ตำแหน่งที่บาดเจ็บ (เช่น ข้อเท้า)',
    causative: 'Hyaline contaminant fungi (Fusarium)',
    causativeTh: 'ราสายใสไม่มีเม็ดสี (Fusarium)',
    lesion: 'Nodules, Ulcers',
    lesionTh: 'ก้อนใต้ผิวหนัง, แผล',
    diagnostic: 'Hyaline septate hyphae',
    diagnosticTh: 'เส้นใยใสมีผนังกั้น (Hyaline hyphae)',
    lymphatic: 'No',
    lymphaticTh: 'ไม่ลามตามท่อน้ำเหลือง',
  },
  {
    id: 'phaeohyphomycosis',
    disease: 'Phaeohyphomycosis',
    diseaseTh: 'ฟีโอไฮโฟไมโคซิส',
    commonSite: 'Trauma site (limbs)',
    commonSiteTh: 'ตำแหน่งที่บาดเจ็บ (แขน/ขา)',
    causative: 'Dematiaceous contaminant fungi (Curvularia)',
    causativeTh: 'ราสีน้ำตาล/ดำ (Curvularia)',
    lesion: 'Nodules, Ulcers',
    lesionTh: 'ก้อนใต้ผิวหนัง, แผล',
    diagnostic: 'Brown pigmented hyphae',
    diagnosticTh: 'เส้นใยสีน้ำตาล (Brown hyphae)',
    lymphatic: 'No',
    lymphaticTh: 'ไม่ลามตามท่อน้ำเหลือง',
  },
  {
    id: 'chromoblastomycosis',
    disease: 'Chromoblastomycosis',
    diseaseTh: 'โครโมบลาสโตไมโคซิส',
    commonSite: 'Exposed limbs (farmers)',
    commonSiteTh: 'แขนขาส่วนนอก (เกษตรกร)',
    causative: 'Dematiaceous mold (Fonsecaea, Phialophora, Cladophialophora)',
    causativeTh: 'ราสีดำ (Fonsecaea, Phialophora, Cladophialophora)',
    lesion: 'Cauliflower-like verrucous lesion',
    lesionTh: 'รอยโรคขรุขระคล้ายดอกกะหล่ำ',
    diagnostic: 'Sclerotic (Medlar) bodies',
    diagnosticTh: 'Sclerotic (Medlar) bodies',
    lymphatic: 'No',
    lymphaticTh: 'ไม่ลามตามท่อน้ำเหลือง',
  },
  {
    id: 'mycetoma',
    disease: 'Mycetoma',
    diseaseTh: 'ไมซีโตมา',
    commonSite: 'Lower limbs (foot)',
    commonSiteTh: 'ขาส่วนล่าง / เท้า',
    causative: 'Scedosporium, Exophiala (fungal) vs. Actinomyces (bacterial)',
    causativeTh: 'Scedosporium, Exophiala (รา) เทียบ Actinomyces (แบคทีเรีย)',
    lesion: 'Tumefaction, draining sinuses & grains',
    lesionTh: 'บวมโต รูเปิดระบายหนอง และเม็ดเกรน',
    diagnostic: 'Grains (white-yellow or black)',
    diagnosticTh: 'เม็ดเกรน (Grains)',
    lymphatic: 'No (local deep tissue)',
    lymphaticTh: 'ไม่ลามตามท่อน้ำเหลือง',
  },
  {
    id: 'sporotrichosis',
    disease: 'Sporotrichosis',
    diseaseTh: 'สปอโรทริโคซิส',
    commonSite: 'Upper limbs (rose gardener)',
    commonSiteTh: 'แขน/ข้อมือ (คนสวนกุหลาบ)',
    causative: 'Sporothrix schenckii (dimorphic)',
    causativeTh: 'Sporothrix schenckii (ราสองรูป)',
    lesion: 'Ulcers, ascending nodules',
    lesionTh: 'แผลและตุ่มนูนเรียงเป็นแนว',
    diagnostic: 'Asteroid bodies (Splendore-Hoeppli)',
    diagnosticTh: 'Asteroid bodies (Splendore-Hoeppli)',
    lymphatic: 'Spreads along lymphatic channels',
    lymphaticTh: 'ลุกลามตามท่อน้ำเหลือง',
  },
];

export const STATION3_SLOTS: Station3Slot[] = [
  {
    id: 'slot_hyalo_diag',
    rowId: 'hyalohyphomycosis',
    col: 'diagnostic',
    answerTileId: 'tile_hyaline_hyphae',
    clue: 'Hyalohyphomycosis shows clear, non-pigmented septate hyphae.',
    clueTh: 'Hyalohyphomycosis พบเส้นใยใสไม่มีเม็ดสี',
  },
  {
    id: 'slot_phaeo_caus',
    rowId: 'phaeohyphomycosis',
    col: 'causative',
    answerTileId: 'tile_demat_contam',
    clue: 'Phaeohyphomycosis is caused by dematiaceous contaminant molds like Curvularia.',
    clueTh: 'Phaeohyphomycosis เกิดจากราสีน้ำตาล เช่น Curvularia',
  },
  {
    id: 'slot_chromo_lesion',
    rowId: 'chromoblastomycosis',
    col: 'lesion',
    answerTileId: 'tile_cauliflower',
    clue: 'Chromoblastomycosis forms slow-growing warty, cauliflower-like plaques.',
    clueTh: 'Chromoblastomycosis เด่นด้วยรอยโรคคล้ายดอกกะหล่ำ',
  },
  {
    id: 'slot_chromo_diag',
    rowId: 'chromoblastomycosis',
    col: 'diagnostic',
    answerTileId: 'tile_sclerotic',
    clue: 'Thick-walled golden-brown muriform cells are the hallmark of Chromoblastomycosis.',
    clueTh: 'เซลล์กลมผนังหนาสีน้ำตาล (Sclerotic bodies) พบใน Chromoblastomycosis',
  },
  {
    id: 'slot_mycetoma_lesion',
    rowId: 'mycetoma',
    col: 'lesion',
    answerTileId: 'tile_triad',
    clue: 'Mycetoma triad: tumefaction, draining sinus tracts, and extruded grains.',
    clueTh: 'Mycetoma เด่นด้วยอาการบวม รูเปิดระบายหนอง และเม็ดเกรน',
  },
  {
    id: 'slot_mycetoma_lymph',
    rowId: 'mycetoma',
    col: 'lymphatic',
    answerTileId: 'tile_no_lymph',
    clue: 'Mycetoma stays localized to deep tissue/bone and does NOT spread via lymphatics.',
    clueTh: 'Mycetoma ไม่ลุกลามตามท่อน้ำเหลือง',
  },
  {
    id: 'slot_sporo_diag',
    rowId: 'sporotrichosis',
    col: 'diagnostic',
    answerTileId: 'tile_asteroid',
    clue: 'Splendore-Hoeppli eosinophilic star-like halos around yeasts in Sporotrichosis.',
    clueTh: 'พบ Asteroid bodies รอบเซลล์ยีสต์ใน Sporotrichosis',
  },
  {
    id: 'slot_sporo_lymph',
    rowId: 'sporotrichosis',
    col: 'lymphatic',
    answerTileId: 'tile_yes_lymph',
    clue: 'Sporotrichosis classically ascends along upper-limb lymphatic vessels.',
    clueTh: 'Sporotrichosis ลุกลามเป็นแนวตามท่อน้ำเหลือง',
  },
];

export const STATION3_TILES: Station3Tile[] = [
  {
    id: 'tile_sclerotic',
    label: 'Sclerotic (Medlar) bodies',
    labelTh: 'Sclerotic (Medlar) bodies',
    category: 'diagnostic',
  },
  {
    id: 'tile_yes_lymph',
    label: 'Spreads along lymphatic channels',
    labelTh: 'ลุกลามตามท่อน้ำเหลือง',
    category: 'lymphatic',
  },
  {
    id: 'tile_triad',
    label: 'Tumefaction, draining sinuses & grains',
    labelTh: 'บวมโต รูเปิดระบายหนอง และเม็ดเกรน',
    category: 'lesion',
  },
  {
    id: 'tile_hyaline_hyphae',
    label: 'Hyaline septate hyphae',
    labelTh: 'เส้นใยใสมีผนังกั้น',
    category: 'diagnostic',
  },
  {
    id: 'tile_demat_contam',
    label: 'Dematiaceous contaminant fungi (Curvularia)',
    labelTh: 'ราสีน้ำตาล (Curvularia)',
    category: 'causative',
  },
  {
    id: 'tile_asteroid',
    label: 'Asteroid bodies (Splendore-Hoeppli)',
    labelTh: 'Asteroid bodies (Splendore-Hoeppli)',
    category: 'diagnostic',
  },
  {
    id: 'tile_cauliflower',
    label: 'Cauliflower-like verrucous lesion',
    labelTh: 'รอยโรคขรุขระคล้ายดอกกะหล่ำ',
    category: 'lesion',
  },
  {
    id: 'tile_no_lymph',
    label: 'No (local deep tissue)',
    labelTh: 'ไม่ลามตามท่อน้ำเหลือง',
    category: 'lymphatic',
  },
];
