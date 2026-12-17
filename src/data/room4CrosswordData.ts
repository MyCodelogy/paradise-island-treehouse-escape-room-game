export type CrosswordDirection = 'across' | 'down';

export interface CrosswordWordDef {
  id: string;
  number: number;
  direction: CrosswordDirection;
  row: number;
  col: number;
  answer: string;
  clue: string;
  hint: string;
  thaiHint: string;
}

export interface CrosswordCellDef {
  row: number;
  col: number;
  solution: string | null;
  number: number | null;
  wordIds: string[];
}

export const CROSSWORD_ROWS = 12;
export const CROSSWORD_COLS = 12;

/**
 * Verified 12x12 intersecting mycology crossword grid:
 *  0: A M A N I T A . . C . .
 *  1: . Y . . . . . . . H . .
 *  2: . C . M U S C A R I N E
 *  3: . E . . . . . F . T . R
 *  4: . L . . . . . L . I . G
 *  5: . I . . . . . A . N . O
 *  6: . U . . . . . T . . . S
 *  7: . M U S H R O O M . . T
 *  8: . . . . . . . X . . . E
 *  9: . P S I L O C I N . . R
 * 10: . . . . . . . N . . . O
 * 11: . . . . . . . . . . . L
 */
export const ROOM4_CROSSWORD_WORDS: CrosswordWordDef[] = [
  {
    id: '1A',
    number: 1,
    direction: 'across',
    row: 0,
    col: 0,
    answer: 'AMANITA',
    clue: 'Deadly mushroom genus containing amatoxins (Death Cap & Destroying Angel).',
    hint: 'Starts with A; includes A. phalloides, the leading cause of fatal mushroom poisoning.',
    thaiHint: 'สกุลเห็ดพิษร้ายแรงที่มีสารอะมาทอกซิน (เช่น เห็ดระโงกหิน) ทำลายตับเฉียบพลัน',
  },
  {
    id: '4A',
    number: 4,
    direction: 'across',
    row: 2,
    col: 3,
    answer: 'MUSCARINE',
    clue: 'Cholinergic mushroom toxin causing sweating, salivation, lacrimation, and bradycardia.',
    hint: '9-letter parasympathetic toxin originally isolated from Amanita muscaria.',
    thaiHint: 'สารพิษจากเห็ดที่กระตุ้นระบบพาราซิมพาเทติก ทำให้เหงื่อออก น้ำลายไหล และหัวใจเต้นช้า',
  },
  {
    id: '7A',
    number: 7,
    direction: 'across',
    row: 7,
    col: 1,
    answer: 'MUSHROOM',
    clue: 'Fleshy spore-bearing fruiting body of a macrofungus, typically with a cap and stipe.',
    hint: '8-letter common name for the macroscopic fruiting body of basidiomycete fungi.',
    thaiHint: 'ดอกเห็ด หรือโครงสร้างสืบพันธุ์ขนาดใหญ่ของเชื้อราที่สร้างสปอร์ มีหมวกและก้าน',
  },
  {
    id: '8A',
    number: 8,
    direction: 'across',
    row: 9,
    col: 1,
    answer: 'PSILOCIN',
    clue: 'Active hallucinogenic indole alkaloid formed by dephosphorylation of psilocybin.',
    hint: '8-letter active tryptamine compound in psychoactive fungi acting on serotonin receptors.',
    thaiHint: 'สารออกฤทธิ์หลอนประสาทในเห็ดขี้ควาย ซึ่งเปลี่ยนมาจากไซโลไซบิน ออกฤทธิ์ต่อตัวรับซีโรโทนิน',
  },
  {
    id: '2D',
    number: 2,
    direction: 'down',
    row: 0,
    col: 1,
    answer: 'MYCELIUM',
    clue: 'Interwoven vegetative network of branching fungal hyphae that absorbs nutrients.',
    hint: '8-letter mass of thread-like hyphae forming the main body of a mold or fungus.',
    thaiHint: 'กลุ่มเส้นใยเชื้อราที่แตกแขนงสานกันเป็นร่างแห เพื่อดูดซึมสารอาหาร',
  },
  {
    id: '3D',
    number: 3,
    direction: 'down',
    row: 0,
    col: 9,
    answer: 'CHITIN',
    clue: 'Tough nitrogen-containing polysaccharide that gives fungal cell walls structural strength.',
    hint: '6-letter N-acetylglucosamine polymer also found in arthropod exoskeletons.',
    thaiHint: 'พอลิแซ็กคาไรด์โครงสร้างแข็งแรงในผนังเซลล์ของเชื้อรา (พบในเปลือกแมลงด้วย)',
  },
  {
    id: '5D',
    number: 5,
    direction: 'down',
    row: 2,
    col: 7,
    answer: 'AFLATOXIN',
    clue: 'Potent hepatocarcinogenic mycotoxin produced by Aspergillus flavus on stored grains and peanuts.',
    hint: '9-letter food-contaminant mycotoxin strongly linked to liver cancer.',
    thaiHint: 'สารพิษจากรา Aspergillus flavus ในถั่วลิสงและธัญพืชเก็บชื้น เป็นสารก่อมะเร็งตับรุนแรง',
  },
  {
    id: '6D',
    number: 6,
    direction: 'down',
    row: 2,
    col: 11,
    answer: 'ERGOSTEROL',
    clue: 'Primary sterol in fungal cell membranes targeted by azole and polyene antifungals.',
    hint: '10-letter fungal membrane equivalent of mammalian cholesterol.',
    thaiHint: 'สเตอรอลหลักในเยื่อหุ้มเซลล์เชื้อรา เป็นเป้าหมายของยาต้านเชื้อรากลุ่มเอโซลและแอมโฟเทอริซินบี',
  },
];

export function buildCrosswordGrid(): CrosswordCellDef[][] {
  const grid: CrosswordCellDef[][] = [];
  for (let r = 0; r < CROSSWORD_ROWS; r++) {
    const row: CrosswordCellDef[] = [];
    for (let c = 0; c < CROSSWORD_COLS; c++) {
      row.push({ row: r, col: c, solution: null, number: null, wordIds: [] });
    }
    grid.push(row);
  }

  for (const w of ROOM4_CROSSWORD_WORDS) {
    const dr = w.direction === 'down' ? 1 : 0;
    const dc = w.direction === 'across' ? 1 : 0;
    for (let i = 0; i < w.answer.length; i++) {
      const r = w.row + dr * i;
      const c = w.col + dc * i;
      const cell = grid[r][c];
      const ch = w.answer[i];
      if (cell.solution !== null && cell.solution !== ch) {
        throw new Error(`Crossword intersection mismatch at (${r},${c}): ${cell.solution} vs ${ch}`);
      }
      cell.solution = ch;
      if (i === 0) {
        cell.number = w.number;
      }
      if (!cell.wordIds.includes(w.id)) {
        cell.wordIds.push(w.id);
      }
    }
  }

  return grid;
}

export function getWordCells(w: CrosswordWordDef): Array<{ row: number; col: number }> {
  const dr = w.direction === 'down' ? 1 : 0;
  const dc = w.direction === 'across' ? 1 : 0;
  const out: Array<{ row: number; col: number }> = [];
  for (let i = 0; i < w.answer.length; i++) {
    out.push({ row: w.row + dr * i, col: w.col + dc * i });
  }
  return out;
}
