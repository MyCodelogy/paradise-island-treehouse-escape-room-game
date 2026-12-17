export interface IndiaInkChoice {
  id: string;
  label: string;
  italic?: boolean;
  isCorrect: boolean;
  wrongFeedback: string;
  wrongFeedbackTh: string;
}

export const ROOM6_STATION_A_CASE = {
  modalTitle: 'INDIA INK CSF LAB',
  roomBadge: 'ROOM 6 • STATION A',
  vignetteTitle: 'CLINICAL CASE VIGNETTE',
  vignetteEn:
    'A 43-year-old immunocompromised woman presented with a preceding respiratory infection, fever (38°C), 6 weeks of persistent headache, and 15 days of neck stiffness. An India ink negative stain of cerebrospinal fluid (CSF) was prepared.',
  vignetteTh:
    'หญิงอายุ 43 ปี ภูมิคุ้มกันบกพร่อง มีประวัติติดเชื้อทางเดินหายใจมาก่อน มีไข้ (38°C) ปวดศีรษะต่อเนื่อง 6 สัปดาห์ และคอแข็ง 15 วัน แพทย์ได้ส่งตรวจน้ำไขสันหลัง (CSF) ด้วยวิธีย้อมสีหมึกอินเดีย (India ink negative stain)',

  step1: {
    tabTitle: 'STEP 1: NEGATIVE STAIN PREP',
    heading: 'PREPARE THE INDIA INK NEGATIVE STAIN',
    instructionEn:
      'Tap the India ink dropper to add a drop of dark carbon ink to the patient’s cerebrospinal fluid (CSF) droplet on the glass slide.',
    instructionTh:
      'แตะหลอดหยดหมึกอินเดียเพื่อหยดหมึกคาร์บอนสีเข้มลงบนหยดน้ำไขสันหลัง (CSF) บนสไลด์แก้ว',
    principleTitle: 'HOW NEGATIVE STAINING WORKS',
    principleEn:
      'Carbon particles in India ink cannot penetrate the thick, clear outer layer surrounding the fungal cells. Instead, the dark ink particles settle around the outside, darkening the background so the clear outer zone stands out brightly as a luminous "halo".',
    principleTh:
      'อนุภาคคาร์บอนในหมึกอินเดียไม่สามารถซึมผ่านชั้นนอกใสที่หนาห่อหุ้มเซลล์เชื้อราได้ จึงทำให้พื้นหลังมืดลงและเผยให้เห็นวงแหวนใสสว่าง ("halo") รอบเซลล์เชื้อราอย่างชัดเจน',
  },

  step2: {
    tabTitle: 'STEP 2: MICROSCOPE & HALO',
    heading: 'EXAMINE THE CSF SLIDE & IDENTIFY THE HALO',
    slideTaskEn:
      'Click or tap all 3 narrow-based budding yeasts surrounded by bright clear halos on the microscope field. Avoid normal CSF cells.',
    slideTaskTh:
      'คลิกหรือแตะเซลล์ยีสต์แตกหน่อคอแคบที่มีวงแหวนใสสว่าง (halo) ครบทั้ง 3 เซลล์บนสไลด์ หลีกเลี่ยงเซลล์เม็ดเลือดปกติในน้ำไขสันหลัง',
    questionEn:
      "Which structure is seen as 'a halo' when stained with India ink preparation and examined under the microscope?",
    questionTh:
      'โครงสร้างใดที่มองเห็นเป็น "วงแหวนใส (halo)" เมื่อย้อมด้วยหมึกอินเดีย (India ink) และส่องตรวจด้วยกล้องจุลทรรศน์?',
    beginnerClueEn:
      'This thick, gelatinous extracellular sugar coat sits outside the fungal cell wall, acts as a major antiphagocytic virulence factor, and physically repels dark India ink carbon particles.',
    beginnerClueTh:
      'คำใบ้: ชั้นเจลาตินหนาที่ทำจากน้ำตาลโพลีแซ็กคาไรด์หุ้มอยู่ด้านนอกผนังเซลล์เชื้อรา ช่วยป้องกันการถูกจับกินโดยเม็ดเลือดขาว และกันไม่ให้อนุภาคคาร์บอนของหมึกอินเดียซึมผ่าน',
    correctExplainEn:
      'Correct! The thick polysaccharide capsule excludes the dark carbon particles of India ink, creating the classic bright clear "halo" around each narrow-based budding yeast.',
    correctExplainTh:
      'ถูกต้อง! แคปซูลโพลีแซ็กคาไรด์ (Polysaccharide capsule) ที่หนาจะกันอนุภาคคาร์บอนของหมึกอินเดีย ทำให้เห็นเป็นวงแหวนใสสว่าง (halo) รอบเซลล์ยีสต์แตกหน่อคอแคบ',
    choices: [
      {
        id: 'capsule',
        label: 'Polysaccharide capsule',
        isCorrect: true,
        wrongFeedback: '',
        wrongFeedbackTh: '',
      },
      {
        id: 'cell_wall',
        label: 'Cell wall',
        isCorrect: false,
        wrongFeedback:
          'Not quite — the rigid fungal cell wall outlines the yeast body itself, not the wide clear zone excluding India ink outside it.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — ผนังเซลล์ (cell wall) เป็นขอบของตัวเซลล์ยีสต์เอง ไม่ใช่วงแหวนใสกว้างที่กันหมึกอินเดียอยู่ด้านนอก',
      },
      {
        id: 'nucleus',
        label: 'Nucleus',
        isCorrect: false,
        wrongFeedback:
          'Not quite — the nucleus sits inside the yeast cell and is not what produces the wide extracellular clear halo.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — นิวเคลียสอยู่ภายในเซลล์ ไม่ใช่โครงสร้างภายนอกที่ทำให้เกิดวงแหวนใสรอบเซลล์',
      },
      {
        id: 'lipid_droplet',
        label: 'Lipid droplet',
        isCorrect: false,
        wrongFeedback:
          'Not quite — intracellular lipid droplets appear as tiny refractile dots inside cells, whereas the India ink halo is an outer antiphagocytic coat.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — หยดไขมันอยู่ภายในเซลล์เป็นจุดเล็กๆ ไม่ใช่ชั้นห่อหุ้มภายนอกที่กันหมึกอินเดีย',
      },
    ] as IndiaInkChoice[],
  },

  step3: {
    tabTitle: 'STEP 3: ORGANISM ID',
    heading: 'IDENTIFY THE CAUSATIVE FUNGUS',
    questionEn:
      'Based on the immunocompromised patient’s subacute meningitis (6-week headache, neck stiffness, fever) and the CSF India ink finding of narrow-based budding yeasts with thick polysaccharide capsules, which fungus is the causative agent?',
    questionTh:
      'จากอาการเยื่อหุ้มสมองอักเสบกึ่งเฉียบพลันในผู้ป่วยภูมิคุ้มกันบกพร่อง (ปวดศีรษะ 6 สัปดาห์ คอแข็ง มีไข้) ร่วมกับผลย้อม India ink ที่พบยีสต์แตกหน่อคอแคบที่มีแคปซูลโพลีแซ็กคาไรด์หนา เชื้อราก่อโรคคือชนิดใด?',
    beginnerClueEn:
      'Think of an encapsulated basidiomycete yeast acquired by inhalation (often linked to pigeon droppings or eucalyptus trees) that disseminates to the CNS in immunocompromised hosts.',
    beginnerClueTh:
      'คำใบ้: เชื้อรายีสต์ที่มีแคปซูลหนา ติดเชื้อทางการสูดดม (มักเกี่ยวข้องกับมูลนกพิราบหรือต้นยูคาลิปตัส) และแพร่กระจายสู่ระบบประสาทส่วนกลางในผู้ป่วยภูมิคุ้มกันบกพร่อง',
    choices: [
      {
        id: 'cryptococcus',
        label: 'Cryptococcus neoformans / C. gattii',
        italic: true,
        isCorrect: true,
        wrongFeedback: '',
        wrongFeedbackTh: '',
      },
      {
        id: 'candida',
        label: 'Candida albicans',
        italic: true,
        isCorrect: false,
        wrongFeedback:
          'Not quite — Candida albicans forms budding yeasts with pseudohyphae/true hyphae and lacks a thick polysaccharide capsule on India ink.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — Candida albicans สร้าง pseudohyphae/true hyphae และไม่มีแคปซูลโพลีแซ็กคาไรด์หนาเมื่อย้อม India ink',
      },
      {
        id: 'histoplasma',
        label: 'Histoplasma capsulatum',
        italic: true,
        isCorrect: false,
        wrongFeedback:
          'Not quite — despite its name, Histoplasma capsulatum has NO true capsule; it is a tiny intracellular yeast inside macrophages.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — แม้ชื่อจะมีคำว่า capsulatum แต่ Histoplasma ไม่มีแคปซูลจริง เป็นยีสต์ขนาดเล็กที่อยู่ในเซลล์ macrophage',
      },
      {
        id: 'aspergillus',
        label: 'Aspergillus fumigatus',
        italic: true,
        isCorrect: false,
        wrongFeedback:
          'Not quite — Aspergillus fumigatus is a mold forming septate hyphae with acute-angle (45°) branching, not encapsulated yeasts in CSF.',
        wrongFeedbackTh:
          'ยังไม่ถูกต้อง — Aspergillus fumigatus เป็นราสายที่มีผนังกั้นและแตกกิ่งมุมแหลม 45 องศา ไม่ใช่ยีสต์มีแคปซูลในน้ำไขสันหลัง',
      },
    ] as IndiaInkChoice[],
    solvedTitle: 'DIAGNOSIS CONFIRMED: CRYPTOCOCCAL MENINGITIS',
    solvedBodyEn:
      'Excellent clinical microscopy! Cryptococcus neoformans / C. gattii is an encapsulated, narrow-based budding yeast. Its thick polysaccharide capsule excludes India ink carbon particles, producing the unmistakable clear halo in CSF.',
    solvedBodyTh:
      'วินิจฉัยถูกต้อง! Cryptococcus neoformans / C. gattii เป็นเชื้อรายีสต์แตกหน่อคอแคบที่มีแคปซูลโพลีแซ็กคาไรด์หนา ซึ่งกันอนุภาคหมึกอินเดียจนเห็นเป็นวงแหวนใสชัดเจนในน้ำไขสันหลัง',
    nextStationPromptEn:
      'Station A complete! Walk across Room 6 to the opposite bench (Station B: Hyphal Morphology Console) to complete the second opportunistic mycoses station and unlock the Escape Boat letter clue.',
    nextStationPromptTh:
      'ผ่านสถานี A แล้ว! เดินข้ามห้อง 6 ไปยังโต๊ะฝั่งตรงข้าม (Station B: Hyphal Morphology Console) เพื่อทำสถานีที่สองให้ครบและปลดล็อกรหัสตัวอักษรเรือหลบหนี',
  },
};
