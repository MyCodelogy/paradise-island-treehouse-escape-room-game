export type ContaminantId =
  | 'rhodotorula'
  | 'rhizopus'
  | 'penicillium'
  | 'fusarium'
  | 'scopulariopsis'
  | 'curvularia'
  | 'cladosporium'
  | 'aspergillus';

export const ROOM1_STAGE2_SCENARIO_IDS: readonly ContaminantId[] = [
  'rhodotorula',
  'cladosporium',
  'rhizopus',
  'fusarium',
] as const;


export interface MorphologyChoice {
  id: string;
  label: string;
  isCorrect: boolean;
}

export const ROOM1_WATERCOLOR_SHEET_PATH = 'assets/illustrations/contaminant_fungi.jpg';

/**
 * Exact normalized [0..1] interior bounds of the 4x2 watercolor specimen grid
 * in contaminant_fungi.jpg (1998x787), trimming the white outer frame and inner
 * white gutters cleanly with a 2px safety inset so no neighboring panel or white
 * border ever bleeds into a cropped specimen panel.
 */
export const ROOM1_SHEET_ROW_BOUNDS: readonly { y0: number; y1: number }[] = [
  { y0: 19 / 787, y1: 384 / 787 },
  { y0: 409 / 787, y1: 764 / 787 },
] as const;

export const ROOM1_SHEET_COL_BOUNDS: readonly { x0: number; x1: number }[] = [
  { x0: 19 / 1998, x1: 482 / 1998 },
  { x0: 509 / 1998, x1: 982 / 1998 },
  { x0: 1014 / 1998, x1: 1487 / 1998 },
  { x0: 1514 / 1998, x1: 1980 / 1998 },
] as const;

export interface ContaminantFungusSpec {
  id: ContaminantId;
  flagNumber: number;
  name: string;
  shortCode: string;
  imagePath: string;
  sheetGridPos: { row: number; col: number };
  flagPos: { col: number; row: number };
  // Stage 1: Morphology Recognition
  morphologyShort: string;
  morphologyPrompt: string;
  morphologyChoices: MorphologyChoice[];
  beginnerClueEn: string;
  beginnerClueTh: string;
  morphologyPearlEn: string;
  morphologyPearlTh: string;
  // Stage 2: Clinical Infection Triage
  clinicalTitle: string;
  clinicalScenarioEn: string;
  clinicalScenarioTh: string;
  clinicalClueEn: string;
  clinicalClueTh: string;
  clinicalPearlEn: string;
  clinicalPearlTh: string;
}

/**
 * 15 x 11 compact retro arcade lab maze:
 * 1 = bright lime-green maze block (#58CC1B)
 * 0 = warm golden-tan walkable corridor (#E5B45B)
 * Verified fully connected with multiple loops for smooth arcade steering.
 */
export const ROOM1_MAZE_COLS = 15;
export const ROOM1_MAZE_ROWS = 11;

export const ROOM1_MAZE_GRID: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1],
  [1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export const ROOM1_PLAYER_START = { col: 7, row: 5 };

export const ROOM1_CONTAMINANT_FUNGI: ContaminantFungusSpec[] = [
  {
    id: 'rhodotorula',
    flagNumber: 1,
    name: 'Rhodotorula',
    shortCode: 'RHO',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 0, col: 0 },
    flagPos: { col: 1, row: 1 },
    morphologyShort: 'Budding blastoconidia (yeast)',
    morphologyPrompt:
      'Examine this Lactophenol Cotton Blue slide of Rhodotorula. Which signature microscopic morphology is shown?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Round-to-oval budding blastoconidia (yeast cells) without true hyphae',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Broad ribbon-like coenocytic hyphae bearing globose sporangia',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Brush-like conidiophores with flask-shaped phialides and conidial chains',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Curved, brown multi-celled poroconidia with an enlarged central cell',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Notice the uniform single oval yeast cells pinching off small daughter buds—no filamentous hyphae or spore-bearing stalks are present.',
    beginnerClueTh:
      'สังเกตเซลล์ยีสต์ทรงรีที่แตกหน่อ (budding blastoconidia) กระจายตัวสม่ำเสมอ โดยไม่พบเส้นใยราหรือก้านชูสปอร์',
    morphologyPearlEn:
      'Rhodotorula is an encapsulated, carotenoid-pigmented (coral-pink colony) environmental yeast showing round-to-oval budding blastoconidia on Lactophenol Cotton Blue.',
    morphologyPearlTh:
      'Rhodotorula เป็นยีสต์ที่สร้างโคโลนีสีส้มอมชมพู ใต้กล้อง Lactophenol Cotton Blue พบเซลล์ยีสต์แตกหน่อ (budding blastoconidia) ทรงกลมถึงรีชัดเจน',
    clinicalTitle: 'Catheter-Related Fungemia',
    clinicalScenarioEn:
      'An immunocompromised ICU patient with a long-term central venous catheter develops persistent fever and positive blood cultures growing coral-pink yeast colonies.',
    clinicalScenarioTh:
      'ผู้ป่วยภูมิคุ้มกันบกพร่องใน ICU ที่มีสายสวนหลอดเลือดดำส่วนกลางเป็นเวลานาน มีไข้ต่อเนื่องและเพาะเชื้อจากเลือดพบยีสต์โคโลนีสีส้มชมพู',
    clinicalClueEn:
      'Think of an environmental yeast that readily forms biofilms on central venous catheters and causes line-associated fungemia.',
    clinicalClueTh:
      'นึกถึงยีสต์ในสิ่งแวดล้อมที่ชอบเกาะสร้างไบโอฟิล์มบนสายสวนหลอดเลือดดำส่วนกลางและก่อภาวะเชื้อราในกระแสเลือด',
    clinicalPearlEn:
      'Rhodotorula is a classic cause of central venous catheter-related fungemia in immunocompromised or ICU patients; catheter removal plus amphotericin B is key (it is intrinsically resistant to echinocandins and often fluconazole).',
    clinicalPearlTh:
      'Rhodotorula เป็นสาเหตุสำคัญของภาวะ fungemia ที่สัมพันธ์กับสายสวนหลอดเลือดดำส่วนกลาง ต้องถอดสายสวนร่วมกับให้ยาต้านเชื้อราที่เหมาะสม',
  },
  {
    id: 'rhizopus',
    flagNumber: 2,
    name: 'Rhizopus',
    shortCode: 'RHZ',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 0, col: 1 },
    flagPos: { col: 13, row: 1 },
    morphologyShort: 'Broad coenocytic hyphae & sporangia',
    morphologyPrompt:
      'Inspect this Lactophenol Cotton Blue slide of Rhizopus. Which hallmark microscopic feature identifies this Mucorales mold?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Broad, aseptate (coenocytic) hyphae with sporangiophores and globose sporangia',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Multicellular banana- or canoe-shaped macroconidia with pointed tips',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Chains of rough-walled lemon-shaped annelloconidia with flat bases',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Branched tree-like chains of small pigmented blastoconidia',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Look for wide, uninterrupted ribbon-like hyphae lacking cross-walls, topped by round sacs (sporangia) packed with sporangiospores.',
    beginnerClueTh:
      'มองหาเส้นใยขนาดใหญ่ไร้ผนังกั้น (coenocytic/aseptate hyphae) ที่มีก้านชูถุงสปอร์ทรงกลม (sporangia) อัดแน่นด้วยสปอร์',
    morphologyPearlEn:
      'Rhizopus produces broad, pauci-septate/coenocytic hyphae, unbranched sporangiophores, globose sporangia with columellae, and nodal rhizoids directly beneath the sporangiophores.',
    morphologyPearlTh:
      'Rhizopus มีเส้นใยกว้างไร้ผนังกั้น ก้านชูถุงสปอร์ทรงกลม (sporangium) และมีรากเทียม (rhizoids) อยู่ตรงโคนก้าน',
    clinicalTitle: 'Rhino-Orbital / Mucocutaneous Infection',
    clinicalScenarioEn:
      'A patient with poorly controlled diabetic ketoacidosis presents with rapidly progressive facial pain, black nasal eschar, orbital swelling, and angioinvasion.',
    clinicalScenarioTh:
      'ผู้ป่วยเบาหวานที่คุมน้ำตาลไม่ได้และมีภาวะ DKA มาด้วยอาการปวดใบหน้าลุกลามเร็ว มีเนื้อตายสีดำในโพรงจมูก และตาบวมโปน',
    clinicalClueEn:
      'Rapidly angioinvasive infection in uncontrolled diabetes/DKA or severe immunocompromise is the signature of Mucorales.',
    clinicalClueTh:
      'การติดเชื้อลุกลามเข้าหลอดเลือดอย่างรวดเร็วในผู้ป่วยเบาหวาน DKA หรือภูมิคุ้มกันต่ำรุนแรง เป็นลักษณะเด่นของกลุ่ม Mucorales',
    clinicalPearlEn:
      'Rhizopus is the most common agent of mucormycosis (rhino-orbital-cerebral, pulmonary, or mucocutaneous infection) in diabetic ketoacidosis, neutropenia, and iron-overload states.',
    clinicalPearlTh:
      'Rhizopus เป็นสาเหตุอันดับหนึ่งของ mucormycosis (ทั้งบริเวณโพรงจมูก-เบ้าตา-สมอง และผิวหนัง) โดยเฉพาะในผู้ป่วยเบาหวาน DKA',
  },
  {
    id: 'penicillium',
    flagNumber: 3,
    name: 'Penicillium spp.',
    shortCode: 'PEN',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 1, col: 0 },
    flagPos: { col: 1, row: 8 },
    morphologyShort: 'Brush-like phialides (penicillus)',
    morphologyPrompt:
      'Observe this Lactophenol Cotton Blue mount of Penicillium spp. What is its classic conidiophore arrangement?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Brush-like (penicillus) conidiophores with metulae, phialides, and chains of conidia',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Broad ribbon-like aseptate hyphae with round sporangia',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Sickle- or banana-shaped septate macroconidia in clusters',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Single oval budding yeast cells without filamentous structures',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Look for septate hyphae ending in broom- or paintbrush-shaped heads ("penicillus") that extrude neat blue chains of round conidia.',
    beginnerClueTh:
      'สังเกตปลายก้านชูสปอร์ที่แตกกิ่งคล้ายแปรงทาสีหรือไม้กวาด (brush-like phialides) แล้วเรียงสปอร์เป็นสายโซ่ยาว',
    morphologyPearlEn:
      'Penicillium spp. displays hyaline septate hyphae with branching conidiophores forming a broom/brush-like penicillus bearing flask-shaped phialides and basipetal chains of round conidia.',
    morphologyPearlTh:
      'Penicillium spp. มีเส้นใยใสมีผนังกั้นและก้านชูสปอร์รูปแปรง (penicillus) ที่สร้างสายโซ่ phialoconidia เรียงเป็นระเบียบ',
    clinicalTitle: 'Opportunistic Respiratory / Keratitis Involvement',
    clinicalScenarioEn:
      'Usually a laboratory airborne contaminant, yet occasionally implicated in fungal keratitis, otomycosis, or opportunistic allergic/respiratory disease in immunocompromised hosts.',
    clinicalScenarioTh:
      'มักพบเป็นเชื้อปนเปื้อนในอากาศของห้องแล็บ แต่อาจก่อโรคกระจกตาอักเสบ หูชั้นนอกอักเสบ หรือการติดเชื้อทางเดินหายใจฉวยโอกาสในผู้ป่วยภูมิคุ้มกันต่ำ',
    clinicalClueEn:
      'Think of the classic blue-green airborne lab contaminant that rarely causes true invasive disease except opportunistic respiratory, ear, or corneal involvement.',
    clinicalClueTh:
      'นึกถึงราสีเขียวอมฟ้าที่ปนเปื้อนในห้องแล็บได้บ่อย แต่นานๆ ครั้งก่อโรคฉวยโอกาสทางเดินหายใจ หู หรือกระจกตา',
    clinicalPearlEn:
      'Most environmental Penicillium spp. are non-pathogenic contaminants, but they can cause keratitis, otomycosis, hypersensitivity pneumonitis, or rare opportunistic respiratory/cutaneous infections (distinct from dimorphic Talaromyces marneffei).',
    clinicalPearlTh:
      'Penicillium spp. ในสิ่งแวดล้อมส่วนใหญ่มักเป็นเชื้อปนเปื้อน แต่อาจก่อโรคภูมิแพ้ทางเดินหายใจ กระจกตาอักเสบ หรือติดเชื้อฉวยโอกาสได้ (แยกจาก Talaromyces marneffei ซึ่งเป็นราสองรูป)',
  },
  {
    id: 'fusarium',
    flagNumber: 4,
    name: 'Fusarium spp.',
    shortCode: 'FUS',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 0, col: 2 },
    flagPos: { col: 13, row: 8 },
    morphologyShort: 'Banana / canoe-shaped macroconidia',
    morphologyPrompt:
      'Examine this Lactophenol Cotton Blue slide of Fusarium spp. Which unmistakable spore shape confirms the genus?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Curved, sickle-, banana-, or canoe-shaped multicellular macroconidia',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Brush-like phialides forming long parallel chains of round conidia',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Dark brown curved poroconidia with a swollen darker central cell',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Chains of thick-walled globose annelloconidia with flat bases',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Look closely at the abundant crescent-, rice-grain-, or banana-shaped septate spores tapering at both ends.',
    beginnerClueTh:
      'สังเกตสปอร์ขนาดใหญ่ทรงโค้งคล้ายกล้วย เรือแคนู หรือเมล็ดข้าวที่มีผนังกั้นหลายช่องและปลายเรียวแหลม',
    morphologyPearlEn:
      'Fusarium spp. forms hyaline septate hyphae with diagnostic sickle-, canoe-, or banana-shaped multicellular macroconidia (with a subtle foot cell) alongside oval microconidia.',
    morphologyPearlTh:
      'Fusarium spp. สร้าง macroconidia ทรงโค้งคล้ายกล้วยหรือเรือแคนูที่มีหลายผนังกั้น ซึ่งเป็นเอกลักษณ์สำคัญใต้กล้อง Lactophenol Cotton Blue',
    clinicalTitle: 'Fungal Keratitis & Trauma-Related Infection',
    clinicalScenarioEn:
      'Corneal trauma from plant debris causes severe suppurative fungal keratitis; also causes non-dermatophyte onychomycosis and neutropenic fungemia.',
    clinicalScenarioTh:
      'ผู้ใส่คอนแทคเลนส์หรือเกษตรกรที่ถูกเศษพืชบาดตาเกิดกระจกตาอักเสบจากเชื้อราอย่างรุนแรง และยังก่อโรคเชื้อราที่เล็บหรือติดเชื้อแพร่กระจายในผู้ป่วยเม็ดเลือดขาวต่ำได้',
    clinicalClueEn:
      'The leading filamentous mold behind contact-lens and plant-trauma fungal keratitis, as well as non-dermatophyte nail infection.',
    clinicalClueTh:
      'เป็นราสายอันดับต้นๆ ที่ก่อโรคกระจกตาอักเสบจากการใส่คอนแทคเลนส์หรือเศษพืชบาดตา รวมถึงโรคเชื้อราที่เล็บ',
    clinicalPearlEn:
      'Fusarium spp. is a major cause of fungal keratitis (plant trauma or contact lens solutions) and non-dermatophyte onychomycosis, and can yield positive blood cultures in disseminated neutropenic infection.',
    clinicalPearlTh:
      'Fusarium spp. เป็นสาเหตุสำคัญของ fungal keratitis และเชื้อราที่เล็บ และในผู้ป่วยเม็ดเลือดขาวต่ำสามารถเพาะเชื้อขึ้นในเลือดได้',
  },
  {
    id: 'scopulariopsis',
    flagNumber: 5,
    name: 'Scopulariopsis spp.',
    shortCode: 'SCO',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 1, col: 1 },
    flagPos: { col: 3, row: 4 },
    morphologyShort: 'Chains of annelloconidia',
    morphologyPrompt:
      'Inspect this Lactophenol Cotton Blue mount of Scopulariopsis spp. How are its conidia formed and arranged?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Chains of globose-to-lemon-shaped annelloconidia with flat (truncate) bases',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Canoe- or banana-shaped multicellular hyaline macroconidia',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Broad coenocytic hyphae with globose sporangia',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Oval budding yeast blastoconidia without hyphae',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Notice the beaded chains of round, thick-walled spores (annelloconidia) budding sequentially from ring-scarred tips (annellides).',
    beginnerClueTh:
      'สังเกตสายโซ่ของสปอร์ทรงกลมผนังหนาฐานตัดตรง (annelloconidia) ที่เรียงต่อกันออกจากปลายก้าน annellides',
    morphologyPearlEn:
      'Scopulariopsis spp. produces chains of thick-walled, rough or smooth lemon/globose annelloconidia with distinct truncate (flat) bases emerging from cylindrical annellides.',
    morphologyPearlTh:
      'Scopulariopsis spp. สร้างสายโซ่ annelloconidia ทรงกลมถึงรูปลูกแพร์ที่มีฐานตัดตรง (truncate base) บนก้าน annellides',
    clinicalTitle: 'Chronic Nail & Skin Infection',
    clinicalScenarioEn:
      'An older adult presents with chronic, thickened, chalky-yellow toenail dystrophy (non-dermatophyte onychomycosis) that responds poorly to standard dermatophyte therapy.',
    clinicalScenarioTh:
      'ผู้สูงอายุมีเล็บเท้าหนา เปลี่ยนสีเหลืองขุ่นเรื้อรังจากการติดเชื้อราที่ไม่ใช่กลาก (non-dermatophyte onychomycosis) และดื้อต่อยารักษากลากทั่วไป',
    clinicalClueEn:
      'A classic soil saprophyte famous as one of the most common non-dermatophyte causes of chronic toenail and skin infection.',
    clinicalClueTh:
      'ราในดินที่เป็นสาเหตุอันดับต้นๆ ของเชื้อราที่เล็บเท้าเรื้อรังชนิดที่ไม่ใช่กลุ่ม dermatophyte และมักดื้อยา',
    clinicalPearlEn:
      'Scopulariopsis brevicaulis is a leading non-dermatophyte cause of chronic toenail onychomycosis and occasional skin/soft-tissue infection; it is notably refractory to many standard antifungals.',
    clinicalPearlTh:
      'Scopulariopsis spp. เป็นสาเหตุพบบ่อยของเชื้อราที่เล็บเท้าเรื้อรังชนิด non-dermatophyte และมักตอบสนองไม่ดีต่อยาต้านเชื้อราทั่วไป',
  },
  {
    id: 'curvularia',
    flagNumber: 6,
    name: 'Curvularia spp.',
    shortCode: 'CUR',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 1, col: 3 },
    flagPos: { col: 11, row: 4 },
    morphologyShort: 'Curved multi-celled poroconidia',
    morphologyPrompt:
      'Look at this dematiaceous Lactophenol Cotton Blue slide of Curvularia spp. Which distinct spore morphology defines it?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Curved, brown multi-celled poroconidia with a larger, darker central cell',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Hyaline brush-like phialides producing long chains of tiny conidia',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Branched chains of small olive-green shield-shaped blastoconidia',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Broad aseptate hyphae with terminal round sporangia',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Notice the dark brown (dematiaceous) boomerang-shaped spores divided by 3–4 cross-walls, bending where the central cell swells wider.',
    beginnerClueTh:
      'สังเกตสปอร์สีน้ำตาลเข้มทรงโค้งคล้ายบูมเมอแรงที่มีผนังกั้น 3–4 ช่อง และเซลล์ตรงกลางมีขนาดใหญ่และสีเข้มกว่าเซลล์ปลาย',
    morphologyPearlEn:
      'Curvularia spp. is a dematiaceous (darkly pigmented) mold with geniculate (bent-knee) conidiophores bearing curved, 3- to 5-celled poroconidia whose central cell is enlarged and darker.',
    morphologyPearlTh:
      'Curvularia spp. เป็นราสีดำ (dematiaceous mold) ที่สร้าง poroconidia ทรงโค้งหลายเซลล์โดยเซลล์กลางบวมใหญ่และสีเข้มกว่าชัดเจน',
    clinicalTitle: 'Phaeohyphomycosis & Allergic Sinusitis',
    clinicalScenarioEn:
      'A patient with chronic nasal polyps and eosinophilic mucin develops allergic fungal sinusitis, while another with outdoor trauma presents with dark-pigmented subcutaneous phaeohyphomycosis or keratitis.',
    clinicalScenarioTh:
      'ผู้ป่วยไซนัสอักเสบเรื้อรังมีภาวะ allergic fungal sinusitis หรือผู้ป่วยหลังอุบัติเหตุกลางแจ้งเกิดการติดเชื้อราสีดำใต้ผิวหนัง (phaeohyphomycosis) หรือกระจกตาอักเสบ',
    clinicalClueEn:
      'Think of the curved dark-spored dematiaceous mold classically associated with allergic fungal sinusitis and phaeohyphomycosis.',
    clinicalClueTh:
      'นึกถึงราสีดำที่มีสปอร์ทรงโค้ง ซึ่งเป็นสาเหตุคลาสสิกของ allergic fungal sinusitis และ phaeohyphomycosis',
    clinicalPearlEn:
      'Curvularia spp. is a major dematiaceous agent of allergic fungal sinusitis, fungal keratitis, and cutaneous/subcutaneous phaeohyphomycosis following environmental inoculation.',
    clinicalPearlTh:
      'Curvularia spp. เป็นราสีดำที่ก่อโรค allergic fungal sinusitis, keratitis และ phaeohyphomycosis ได้บ่อยหลังสัมผัสสิ่งแวดล้อม',
  },
  {
    id: 'cladosporium',
    flagNumber: 7,
    name: 'Cladosporium spp.',
    shortCode: 'CLA',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 1, col: 2 },
    flagPos: { col: 7, row: 1 },
    morphologyShort: 'Branched chains of blastoconidia',
    morphologyPrompt:
      'Examine this Lactophenol Cotton Blue slide of Cladosporium spp. Which characteristic conidial structure is displayed?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Branched, tree-like chains of small pigmented blastoconidia with dark hila',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Curved brown 4-celled poroconidia with a swollen central cell',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Banana-shaped hyaline macroconidia with pointed ends',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Single unbranched budding yeast cells with no hyphae',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Look for darkly tinted septate hyphae branching into delicate tree-like clusters of tiny chained oval spores ("shield cells" at branch points).',
    beginnerClueTh:
      'สังเกตเส้นใยสีเข้มมีผนังกั้นที่แตกกิ่งเป็นสายโซ่สปอร์ขนาดเล็กคล้ายกิ่งไม้ (branched chains of blastoconidia)',
    morphologyPearlEn:
      'Cladosporium spp. features dematiaceous septate hyphae and erect conidiophores producing fragile, branched acropetal chains of oval blastoconidia with dark attachment scars (hila) and shield-shaped ramoconidia.',
    morphologyPearlTh:
      'Cladosporium spp. มีเส้นใยสีเข้มและสายโซ่ blastoconidia แตกกิ่งคล้ายพุ่มไม้ที่มีรอยแผลสีเข้มตรงจุดต่อ (dark hila)',
    clinicalTitle: 'Opportunistic Respiratory / Cutaneous Involvement',
    clinicalScenarioEn:
      'A ubiquitous airborne outdoor/indoor mold that frequently triggers allergic asthma/rhinitis and rarely causes opportunistic cutaneous, sinus, or respiratory phaeohyphomycosis.',
    clinicalScenarioTh:
      'ราในอากาศที่พบได้ทั่วไปทั้งในและนอกอาคาร กระตุ้นอาการหอบหืดและภูมิแพ้ทางเดินหายใจได้บ่อย และอาจก่อโรคผิวหนังหรือทางเดินหายใจฉวยโอกาสในบางราย',
    clinicalClueEn:
      'One of the most abundant airborne molds worldwide—a classic aeroallergen with rare opportunistic cutaneous, sinus, or respiratory involvement.',
    clinicalClueTh:
      'เป็นราในอากาศที่พบได้บ่อยที่สุดชนิดหนึ่งของโลก กระตุ้นภูมิแพ้ทางเดินหายใจและก่อโรคผิวหนัง/ทางเดินหายใจฉวยโอกาสได้',
    clinicalPearlEn:
      'Cladosporium spp. is among the most common airborne fungal contaminants and respiratory allergens, occasionally causing opportunistic cutaneous, sinus, or pulmonary involvement (distinct from neurotropic Cladophialophora bantiana).',
    clinicalPearlTh:
      'Cladosporium spp. เป็นราปนเปื้อนและสารก่อภูมิแพ้ในอากาศที่พบบ่อยมาก และบางครั้งก่อการติดเชื้อฉวยโอกาสที่ผิวหนังหรือระบบทางเดินหายใจ',
  },
  {
    id: 'aspergillus',
    flagNumber: 8,
    name: 'Aspergillus spp.',
    shortCode: 'ASP',
    imagePath: ROOM1_WATERCOLOR_SHEET_PATH,
    sheetGridPos: { row: 0, col: 3 },
    flagPos: { col: 7, row: 8 },
    morphologyShort: 'Radiating spherical conidial heads (vesicles & phialides)',
    morphologyPrompt:
      'Examine this Lactophenol Cotton Blue slide of Aspergillus spp. Which signature microscopic morphology is shown?',
    morphologyChoices: [
      {
        id: 'a',
        label: 'Radiating spherical conidial heads (vesicles covered in phialides and chains of phialoconidia)',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Brush-like (penicillus) conidiophores without a swollen spherical vesicle',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'Broad, aseptate (coenocytic) hyphae bearing globose sporangia and nodal rhizoids',
        isCorrect: false,
      },
      {
        id: 'd',
        label: 'Curved, sickle- or banana-shaped multicellular hyaline macroconidia',
        isCorrect: false,
      },
    ],
    beginnerClueEn:
      'Look for erect conidiophores ending in prominent spherical swollen vesicles completely fringed with radiating phialides and dense chains of round phialoconidia.',
    beginnerClueTh:
      'สังเกตก้านชูสปอร์ที่ปลายพองเป็นกระเปาะทรงกลม (vesicle) ปกคลุมด้วย phialides และสายโซ่ phialoconidia แผ่เป็นรัศมีรอบหัว',
    morphologyPearlEn:
      'Aspergillus spp. displays hyaline septate hyphae with acute-angle branching and erect conidiophores ending in a swollen spherical vesicle covered in phialides and radiating chains of phialoconidia.',
    morphologyPearlTh:
      'Aspergillus spp. มีเส้นใยใสมีผนังกั้นและก้านชูสปอร์ปลายพองเป็นกระเปาะกลม (vesicle) ปกคลุมด้วย phialides และสายโซ่ phialoconidia แผ่เป็นรัศมี',
    clinicalTitle: 'Aspergilloma / ABPA / Invasive Aspergillosis',
    clinicalScenarioEn:
      'Ubiquitous airborne mold that can cause allergic bronchopulmonary aspergillosis (ABPA), pulmonary fungal ball (aspergilloma), or angioinvasive disease in neutropenia.',
    clinicalScenarioTh:
      'ราในอากาศที่พบได้ทั่วไป สามารถก่อโรคภูมิแพ้ทางเดินหายใจ (ABPA), ก้อนเชื้อราในโพรงปอด (aspergilloma) หรือการติดเชื้อลุกลามในผู้ป่วยเม็ดเลือดขาวต่ำ',
    clinicalClueEn:
      'Aspergillus is classically linked to aspergilloma, ABPA, and invasive pulmonary aspergillosis — check if any of the 4 scenarios on the right describes those, or if this fungus is a distractor candidate.',
    clinicalClueTh:
      'Aspergillus สัมพันธ์กับ aspergilloma, ABPA และ invasive pulmonary aspergillosis — ตรวจสอบว่ามีโจทย์ใดใน 4 ข้อทางขวาตรงหรือไม่ (อาจเป็นตัวลวง)',
    clinicalPearlEn:
      'Aspergillus spp. is a ubiquitous environmental mold and frequent laboratory contaminant, yet clinically important for ABPA, aspergilloma, otomycosis, and invasive aspergillosis.',
    clinicalPearlTh:
      'Aspergillus spp. เป็นราในอากาศที่พบบ่อยทั้งในฐานะเชื้อปนเปื้อนและเชื้อก่อโรคสำคัญ เช่น ABPA, aspergilloma และ invasive aspergillosis',
  },
];

export const ROOM1_STAGE2_SCENARIOS: ContaminantFungusSpec[] = ROOM1_STAGE2_SCENARIO_IDS.map((id) => {
  const found = ROOM1_CONTAMINANT_FUNGI.find((f) => f.id === id);
  if (!found) {
    throw new Error(`Missing Stage 2 scenario spec for ${id}`);
  }
  return found;
});
