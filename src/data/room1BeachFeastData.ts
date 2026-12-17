export type CellWallPartId =
  | 'chitin'
  | 'beta_glucans'
  | 'mannoproteins'
  | 'chitosan'
  | 'alpha_glucans'
  | 'capsule';

export type CellWallSlotId =
  | 'outer_layer'
  | 'inner_glucans'
  | 'inner_chitin'
  | 'other_1'
  | 'other_2'
  | 'other_3';

export interface CellWallComponentDef {
  id: CellWallPartId;
  label: string;
  shortTag: string;
  layerGroup: 'outer' | 'inner_glucans' | 'inner_chitin' | 'other';
  color: string;
  beginnerClue: string;
  thHint: string;
  summary: string;
}

export interface CellWallSlotDef {
  id: CellWallSlotId;
  title: string;
  subtitle: string;
  accepts: CellWallPartId[];
}

export interface MycologyFeastQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  beginnerClue: string;
  thHint: string;
  explanation: string;
}

export const CELL_WALL_COMPONENTS: CellWallComponentDef[] = [
  {
    id: 'mannoproteins',
    label: 'Mannoproteins',
    shortTag: 'Fibrillar outer coat',
    layerGroup: 'outer',
    color: '#1b76b8',
    beginnerClue:
      'Brush-like fibrillar glycoproteins forming the outermost surface layer; mediate adherence and host immune recognition.',
    thHint:
      'แมนโนโปรตีน (Mannoproteins) — ชั้นนอกสุดลักษณะคล้ายแปรง/เส้นใย ทำหน้าที่ยึดเกาะและกระตุ้นระบบภูมิคุ้มกัน',
    summary: 'Outer brush-like fibrillar layer anchored to the β-glucan network.',
  },
  {
    id: 'beta_glucans',
    label: 'β-1,3 & β-1,6 Glucans',
    shortTag: 'Cross-linked network',
    layerGroup: 'inner_glucans',
    color: '#e59a24',
    beginnerClue:
      'Cross-linked β-1,3 and β-1,6 glucan mesh forming the main load-bearing scaffold of the inner cell wall (targeted by echinocandins).',
    thHint:
      'เบต้า-กลูแคน (β-1,3 และ β-1,6 glucan) — โครงข่ายหลักของชั้นในผนังเซลล์ เชื่อมโยงไคตินกับแมนโนโปรตีน',
    summary: 'Cross-linked inner structural glucan scaffold providing tensile strength.',
  },
  {
    id: 'chitin',
    label: 'Chitin',
    shortTag: 'Base structural band',
    layerGroup: 'inner_chitin',
    color: '#3aa655',
    beginnerClue:
      'Rigid N-acetylglucosamine polymer forming the innermost structural band directly above the plasma membrane.',
    thHint:
      'ไคติน (Chitin) — ชั้นในสุดติดกับเยื่อหุ้มเซลล์ (Plasma membrane) ช่วยเสริมความแข็งแรงให้ผนังเซลล์รา',
    summary: 'Innermost structural microfibril band sitting directly above the plasma membrane.',
  },
  {
    id: 'chitosan',
    label: 'Chitosan',
    shortTag: 'Specialized polymer',
    layerGroup: 'other',
    color: '#9b6b2f',
    beginnerClue:
      'Deacetylated derivative of chitin found as an additional component in specialized fungal walls (e.g., Mucorales, Cryptococcus).',
    thHint:
      'ไคโตซาน (Chitosan) — องค์ประกอบเสริมที่ได้จากการดึงหมู่แอซิติลออกจากไคติน เพิ่มความยืดหยุ่นให้ผนังเซลล์',
    summary: 'Additional deacetylated chitin component adding wall flexibility.',
  },
  {
    id: 'alpha_glucans',
    label: 'α-Glucans',
    shortTag: 'Specialized glucan',
    layerGroup: 'other',
    color: '#b4742a',
    beginnerClue:
      'Additional α-linked glucan (e.g., α-1,3-glucan) in certain fungi that helps mask inner β-glucans from host immune detection.',
    thHint:
      'อัลฟา-กลูแคน (α-glucans) — องค์ประกอบเสริมที่พบในเชื้อราบางชนิด ช่วยพรางตัวจากระบบภูมิคุ้มกันของโฮสต์',
    summary: 'Additional α-linked glucan component aiding immune evasion in select fungi.',
  },
  {
    id: 'capsule',
    label: 'Polysaccharides (Capsule)',
    shortTag: 'Specialized outer coat',
    layerGroup: 'other',
    color: '#8c5a2b',
    beginnerClue:
      'Additional mucoid polysaccharide coat (such as glucuronoxylomannan in Cryptococcus) outside the wall that resists phagocytosis.',
    thHint:
      'โพลีแซ็กคาไรด์แคปซูล (Polysaccharides / Capsule) — ชั้นเมือกเสริมหุ้มภายนอก ช่วยป้องกันการถูกเม็ดเลือดขาวจับกิน',
    summary: 'Additional antiphagocytic polysaccharide capsule present in encapsulated fungi.',
  },
];

export const CELL_WALL_SLOTS: CellWallSlotDef[] = [
  {
    id: 'outer_layer',
    title: 'Outer Layer',
    subtitle: 'Radiating brush-like fibrillar surface',
    accepts: ['mannoproteins'],
  },
  {
    id: 'inner_glucans',
    title: 'Inner Layer — Glucan Mesh',
    subtitle: 'Cross-linked inner structural network',
    accepts: ['beta_glucans'],
  },
  {
    id: 'inner_chitin',
    title: 'Inner Layer — Base Band',
    subtitle: 'Directly above the Plasma Membrane',
    accepts: ['chitin'],
  },
  {
    id: 'other_1',
    title: 'Other Component 1',
    subtitle: 'Additional / specialized wall component',
    accepts: ['chitosan', 'alpha_glucans', 'capsule'],
  },
  {
    id: 'other_2',
    title: 'Other Component 2',
    subtitle: 'Additional / specialized wall component',
    accepts: ['chitosan', 'alpha_glucans', 'capsule'],
  },
  {
    id: 'other_3',
    title: 'Other Component 3',
    subtitle: 'Additional / specialized wall component',
    accepts: ['chitosan', 'alpha_glucans', 'capsule'],
  },
];

export const MYCOLOGY_FEAST_QUESTIONS: MycologyFeastQuestion[] = [
  {
    id: 'q_wall_vs_bacteria',
    topic: 'Cell Wall Architecture',
    prompt: 'How does the fungal cell wall fundamentally differ from a typical bacterial cell wall?',
    options: [
      'Fungi are eukaryotes built with chitin, glucans, and mannoproteins rather than bacterial peptidoglycan',
      'Fungi rely on a thick peptidoglycan layer cross-linked by teichoic acids',
      'Fungi lack a cell wall altogether and are surrounded only by cholesterol',
      'Fungi construct their wall solely from lipopolysaccharide (LPS) endotoxin',
    ],
    correctIndex: 0,
    beginnerClue:
      'Think about why β-lactam antibacterial drugs (which block peptidoglycan synthesis) do not treat fungal infections.',
    thHint:
      'เชื้อราเป็นยูคาริโอต (Eukaryote) ผนังเซลล์ประกอบด้วยไคติน กลูแคน และแมนโนโปรตีน ไม่ใช่เพปทิโดไกลแคน (Peptidoglycan) เหมือนแบคทีเรีย',
    explanation:
      'Fungi are eukaryotes whose cell wall consists of chitin, β-glucans, and mannoproteins instead of bacterial peptidoglycan—explaining why penicillins and other antibacterials are ineffective against fungi.',
  },
  {
    id: 'q_ergosterol',
    topic: 'Plasma Membrane Sterol',
    prompt:
      'Which principal sterol stabilizes the fungal plasma membrane and serves as a major target for polyene and azole antifungals?',
    options: ['Cholesterol', 'Ergosterol', 'Peptidoglycan', 'Mycolic acid'],
    correctIndex: 1,
    beginnerClue:
      'Human membranes use cholesterol; fungi synthesize a closely related sterol whose name begins with "Ergo-".',
    thHint:
      'สเตอรอลหลักในเยื่อหุ้มเซลล์เชื้อราคือ เออร์โกสเตอรอล (Ergosterol) ซึ่งเป็นเป้าหมายสำคัญของยาต้านเชื้อรากลุ่ม Polyenes และ Azoles',
    explanation:
      'Ergosterol is the primary sterol in fungal plasma membranes (replacing human cholesterol). Amphotericin B binds ergosterol to form pores, while azoles inhibit ergosterol biosynthesis.',
  },
  {
    id: 'q_yeast_vs_mold',
    topic: 'Fungal Growth Forms',
    prompt: 'Which statement accurately distinguishes yeasts from filamentous molds in medical mycology?',
    options: [
      'Yeasts are prokaryotes lacking a nucleus, while molds are eukaryotic',
      'Yeasts always grow as branching aerial hyphae, whereas molds are strictly unicellular',
      'Yeasts are unicellular and typically reproduce by budding; molds grow as multicellular branching hyphae (mycelium)',
      'Molds reproduce exclusively by binary fission like rod-shaped bacteria',
    ],
    correctIndex: 2,
    beginnerClue:
      'Contrast round budding cells (e.g., Candida) with filamentous thread-like colonies (e.g., Aspergillus).',
    thHint:
      'ยีสต์ (Yeasts) เป็นเซลล์เดี่ยวที่แบ่งตัวด้วยการแตกหน่อ (Budding) ส่วนราสาย (Molds) เจริญเป็นเส้นใยหลายเซลล์เรียกว่า Hyphae',
    explanation:
      'Yeasts are unicellular eukaryotes that reproduce mainly by budding (blastoconidia) or fission, whereas molds form tubular multicellular hyphae that intertwine into a mycelium.',
  },
  {
    id: 'q_wall_function',
    topic: 'Cell Wall Functions',
    prompt: 'In addition to maintaining fungal cell shape, what is a vital biological function of the fungal cell wall?',
    options: [
      'Performing photosynthesis via chlorophyll thylakoids',
      'Storing chromosomal DNA in place of a nuclear envelope',
      'Generating cellular ATP through mitochondrial oxidative phosphorylation',
      'Protecting against osmotic lysis while mediating host adherence and immune recognition',
    ],
    correctIndex: 3,
    beginnerClue:
      'Consider what prevents a fungal cell from bursting in hypotonic fluid and how host immune receptors first sense it.',
    thHint:
      'ผนังเซลล์ราช่วยป้องกันเซลล์แตกจากแรงดันออสโมซิส (Osmotic lysis) คงรูปร่างเซลล์ และเกี่ยวข้องกับการยึดเกาะและการรับรู้โดยระบบภูมิคุ้มกัน',
    explanation:
      'The dynamic fungal cell wall resists internal turgor pressure to prevent osmotic lysis, preserves morphology, and presents surface mannoproteins and glucans that mediate adherence and immune recognition.',
  },
];
