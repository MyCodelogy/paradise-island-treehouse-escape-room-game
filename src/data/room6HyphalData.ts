import { HyphalSpecimenId } from '../ui/Room6HyphalIllustrations';

export interface HyphalChoice {
  id: string;
  label: string;
  italic?: boolean;
  isCorrect: boolean;
  wrongFeedback: string;
  wrongFeedbackTh: string;
}

export interface HyphalIllustrationPanel {
  id: string;
  badge: string;
  captionEn: string;
  captionTh: string;
  specimenId: HyphalSpecimenId;
  altText: string;
  revealedCalloutsEn: string[];
  revealedCalloutsTh: string[];
}

export interface HyphalCaseSpec {
  id: 'case1' | 'case2';
  tabTitle: string;
  specimenBadge: string;
  vignetteTitle: string;
  vignetteEn: string;
  vignetteTh: string;
  panels: HyphalIllustrationPanel[];
  morphologyQuestion: {
    heading: string;
    promptEn: string;
    promptTh: string;
    beginnerClueEn: string;
    beginnerClueTh: string;
    correctExplainEn: string;
    correctExplainTh: string;
    choices: HyphalChoice[];
  };
  diagnosisQuestion: {
    heading: string;
    promptEn: string;
    promptTh: string;
    beginnerClueEn: string;
    beginnerClueTh: string;
    solvedTitle: string;
    solvedBodyEn: string;
    solvedBodyTh: string;
    choices: HyphalChoice[];
  };
}

export const ROOM6_STATION_B_HEADER = {
  roomBadge: 'ROOM 6 • STATION B',
  modalTitle: 'HYPHAL MORPHOLOGY CASES',
};

export const ROOM6_HYPHAL_CASES: HyphalCaseSpec[] = [
  {
    id: 'case1',
    tabTitle: 'CASE 1: PULMONARY SPECIMEN',
    specimenBadge: 'PULMONARY BIOPSY & LCB MOUNT',
    vignetteTitle: 'CLINICAL CASE VIGNETTE',
    vignetteEn:
      'A 6-year-old boy with chronic granulomatous disease (CGD) presented with persistent pulmonary infiltrates. Needle biopsy tissue section (A) and lactophenol cotton blue microscopy (B) were examined.',
    vignetteTh:
      'เด็กชายอายุ 6 ปี เป็นโรคเม็ดเลือดขาวบกพร่องแต่กำเนิด (Chronic Granulomatous Disease: CGD) มาด้วยอาการปอดอักเสบเรื้อรัง แพทย์ส่งตรวจชิ้นเนื้อปอดจากการเจาะดูด (A) และการส่องกล้องย้อมสี Lactophenol Cotton Blue (B)',
    panels: [
      {
        id: 'c1-panel-a',
        badge: 'PANEL A • TISSUE SECTION',
        captionEn: 'Needle biopsy tissue section (histologic stain)',
        captionTh: 'ภาพตัดชิ้นเนื้อปอดจากการเจาะดูด (Needle biopsy)',
        specimenId: 'case1_panel_a',
        altText: 'Pastel scientific illustration of pulmonary needle biopsy tissue section showing branching fungal hyphae',
        revealedCalloutsEn: [
          'Uniform diameter hyphae',
          'Regular cross-walls (septa)',
          'Acute ~45° dichotomous branching',
        ],
        revealedCalloutsTh: [
          'สายราขนาดสม่ำเสมอ',
          'มีผนังกั้น (septate hyphae)',
          'แตกกิ่งมุมแหลม ~45° แบบคู่ (dichotomous)',
        ],
      },
      {
        id: 'c1-panel-b',
        badge: 'PANEL B • LCB MICROSCOPY',
        captionEn: 'Lactophenol cotton blue (LCB) mount',
        captionTh: 'ภาพส่องกล้องย้อมสี Lactophenol Cotton Blue (LCB)',
        specimenId: 'case1_panel_b',
        altText: 'Pastel scientific illustration of lactophenol cotton blue microscopy showing spherical spore-bearing heads',
        revealedCalloutsEn: [
          'Swollen vesicle atop conidiophore',
          'Radiating phialides & conidial chains',
          'Classic radiating conidial heads',
        ],
        revealedCalloutsTh: [
          'กระเปาะปลายก้านชูสปอร์ (vesicle)',
          'phialides และสายสปอร์แผ่เป็นรัศมีรอบหัว',
          'หัวสร้างสปอร์แผ่รัศมี (radiating conidial heads)',
        ],
      },
    ],
    morphologyQuestion: {
      heading: 'STEP 1: IDENTIFY MICROSCOPIC FEATURES',
      promptEn: 'Which combination of microscopic features is demonstrated in Panels A and B?',
      promptTh: 'ลักษณะทางจุลทรรศน์คู่ใดที่ปรากฏในภาพ Panel A และ Panel B?',
      beginnerClueEn:
        'Look closely at Panel A: notice the uniform, parallel-walled filaments divided by septa and forking at sharp ~45° Y-shaped angles. In Panel B, look at the round blue spore heads radiating outward like dandelions.',
      beginnerClueTh:
        'คำใบ้: สังเกต Panel A จะเห็นสายราขนาดสม่ำเสมอ มีผนังกั้น และแตกกิ่งเป็นรูปตัว Y มุมแหลมประมาณ 45 องศา ส่วน Panel B จะเห็นหัวสร้างสปอร์สีน้ำเงินแผ่ออกเป็นรัศมีคล้ายดอกแดนดิไลออน',
      correctExplainEn:
        'Spot on! Panel A shows uniform, parallel-walled septate hyphae with acute 45° dichotomous branching, and Panel B shows characteristic radiating conidial heads.',
      correctExplainTh:
        'ถูกต้อง! Panel A แสดงสายราที่มีผนังกั้นขนาดสม่ำเสมอ แตกกิ่งมุมแหลม 45 องศา และ Panel B แสดงหัวสร้างสปอร์แผ่เป็นรัศมี (radiating conidial heads)',
      choices: [
        {
          id: 'septate_45_radiating',
          label: 'Uniform septate hyphae with acute 45° dichotomous branching + radiating conidial heads',
          isCorrect: true,
          wrongFeedback: '',
          wrongFeedbackTh: '',
        },
        {
          id: 'broad_90_aseptate',
          label: 'Broad, ribbon-like non-septate hyphae with irregular ~90° branching + sporangia',
          isCorrect: false,
          wrongFeedback:
            'Look closely at Panel A — these hyphae are narrow, uniform, and septate with acute ~45° forks, not broad collapsed non-septate ribbons.',
          wrongFeedbackTh:
            'ลองสังเกต Panel A อีกครั้ง — สายรามีขนาดสม่ำเสมอ มีผนังกั้น และแตกกิ่งมุมแหลม ~45° ไม่ใช่สายราแบนกว้างไร้ผนังกั้น',
        },
        {
          id: 'pseudohyphae_buds',
          label: 'Elongated budding yeast chains (pseudohyphae) pinched at every junction',
          isCorrect: false,
          wrongFeedback:
            'Not quite — there are no pinched sausage-link pseudohyphae here; Panel A shows true parallel-walled septate hyphae and Panel B shows radiating conidial heads.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — ภาพนี้ไม่ใช่สายยีสต์คอดกิ่ว (pseudohyphae) แต่เป็นราสายแท้ที่มีผนังกั้นและหัวสร้างสปอร์แผ่เป็นรัศมี',
        },
        {
          id: 'intracellular_yeast',
          label: 'Tiny intracellular oval budding yeasts clustered inside host macrophages',
          isCorrect: false,
          wrongFeedback:
            'Not quite — both panels show filamentous hyphae and fruiting conidial heads rather than tiny intracellular yeasts.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — ทั้งสองภาพแสดงราสาย (hyphae) และหัวสร้างสปอร์ ไม่ใช่ยีสต์ขนาดเล็กภายในเซลล์ macrophage',
        },
      ],
    },
    diagnosisQuestion: {
      heading: 'STEP 2: SELECT THE CLINICAL DIAGNOSIS',
      promptEn:
        'Integrating the boy’s CGD background, persistent pulmonary infiltrates, and the microscopy findings in Panels A & B, what is the diagnosis?',
      promptTh:
        'จากประวัติโรค CGD ปอดอักเสบเรื้อรัง และลักษณะทางจุลทรรศน์ใน Panel A และ B ข้อใดคือการวินิจฉัยที่ถูกต้อง?',
      beginnerClueEn:
        'Chronic granulomatous disease (CGD) impairs phagocyte oxidative burst, causing marked susceptibility to catalase-positive molds that invade lung tissue with 45° septate hyphae and form radiating conidial heads.',
      beginnerClueTh:
        'คำใบ้: ผู้ป่วย CGD มีความเสี่ยงสูงต่อการติดเชื้อราสายที่สร้างเอนไซม์ catalase ซึ่งมีสายราผนังกั้นแตกกิ่งมุมแหลม 45 องศาและสร้างหัวสปอร์แผ่เป็นรัศมี',
      solvedTitle: 'CASE 1 CONFIRMED: INVASIVE ASPERGILLOSIS',
      solvedBodyEn:
        'Excellent clinical microscopy! Aspergillus spp. is a leading cause of invasive pulmonary mycosis in chronic granulomatous disease (CGD). Histopathology reveals uniform septate hyphae branching dichotomously at acute ~45° angles, and LCB mount shows classic radiating conidial heads.',
      solvedBodyTh:
        'วินิจฉัยถูกต้อง! Aspergillus spp. เป็นสาเหตุสำคัญของปอดอักเสบจากเชื้อราชนิดลุกลามในผู้ป่วย CGD โดยพบสายราผนังกั้นขนาดสม่ำเสมอแตกกิ่งมุมแหลม 45° และหัวสปอร์แผ่เป็นรัศมีเมื่อย้อม LCB',
      choices: [
        {
          id: 'aspergillus',
          label: 'Aspergillus spp. / Invasive Aspergillosis',
          italic: true,
          isCorrect: true,
          wrongFeedback: '',
          wrongFeedbackTh: '',
        },
        {
          id: 'mucorales',
          label: 'Mucorales / Mucormycosis',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — Mucorales produces broad, ribbon-like, pauciseptate hyphae with irregular ~90° right-angle branching rather than uniform 45° septate hyphae and radiating conidial heads.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — Mucorales จะมีสายรากว้างแบนคล้ายริบบิ้น ไม่มีผนังกั้น และแตกกิ่งมุมฉาก ~90° ไม่ใช่สายราผนังกั้นแตกกิ่ง 45°',
        },
        {
          id: 'candida',
          label: 'Candida albicans',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — Candida albicans forms budding yeasts and pinched pseudohyphae/true hyphae, never radiating conidial heads.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — Candida albicans สร้างเซลล์ยีสต์แตกหน่อและ pseudohyphae ไม่สร้างหัวสปอร์แผ่เป็นรัศมี',
        },
        {
          id: 'histoplasma',
          label: 'Histoplasma capsulatum',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — in host tissue (37°C), Histoplasma capsulatum appears as tiny intracellular oval yeasts inside macrophages, not septate branching hyphae.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — ในเนื้อเยื่อผู้ป่วย Histoplasma capsulatum จะพบเป็นยีสต์ขนาดเล็กภายใน macrophage ไม่ใช่ราสายแตกกิ่ง',
        },
      ],
    },
  },
  {
    id: 'case2',
    tabTitle: 'CASE 2: ORAL MUCOSAL SPECIMEN',
    specimenBadge: 'ORAL MUCOSAL TISSUE BIOPSY',
    vignetteTitle: 'CLINICAL CASE VIGNETTE',
    vignetteEn:
      'A 43-year-old woman with newly diagnosed acute myeloblastic leukemia (AML) and diabetes mellitus developed fungemia and painful gingival ulceration. Tissue microscopy revealed broad, ribbon-like hyphae.',
    vignetteTh:
      'หญิงอายุ 43 ปี เพิ่งได้รับการวินิจฉัยเป็นมะเร็งเม็ดเลือดขาวเฉียบพลันชนิด AML ร่วมกับโรคเบาหวาน มีภาวะติดเชื้อราในกระแสเลือดและแผลเจ็บที่เหงือก ผลตรวจชิ้นเนื้อพบสายราขนาดกว้างคล้ายริบบิ้น',
    panels: [
      {
        id: 'c2-panel-a',
        badge: 'ORAL MUCOSAL BIOPSY • TISSUE SECTION',
        captionEn: 'Histologic section of gingival ulcer tissue showing broad hyphal elements',
        captionTh: 'ภาพตัดชิ้นเนื้อแผลที่เหงือก แสดงสายราขนาดกว้างในเนื้อเยื่อ',
        specimenId: 'case2_oral_panel',
        altText: 'Pastel scientific illustration of oral mucosal biopsy tissue showing broad folded ribbon-like fungal hyphae',
        revealedCalloutsEn: [
          'Broad, variable-width ribbon-like hyphae',
          'Non-septate (pauciseptate) walls',
          'Irregular ~90° right-angle branching',
        ],
        revealedCalloutsTh: [
          'สายราขนาดกว้างคล้ายริบบิ้น พับงอได้',
          'ไม่มีผนังกั้น (non-septate / pauciseptate)',
          'แตกกิ่งไม่เป็นระเบียบที่มุมฉาก ~90°',
        ],
      },
    ],
    morphologyQuestion: {
      heading: 'STEP 1: IDENTIFY HYPHAL MORPHOLOGY',
      promptEn: 'Which hyphal morphology distinguishes the fungal elements shown in this oral mucosal tissue section?',
      promptTh: 'ลักษณะเด่นของสายราที่พบในชิ้นเนื้อเยื่อบุช่องปากนี้คือข้อใด?',
      beginnerClueEn:
        'Compare this slide with Case 1: here the hyphae are much wider, twisted and folded like flat ribbons, lack regular cross-walls (septa), and branch off at wide ~90° right angles (see pointer arrow).',
      beginnerClueTh:
        'คำใบ้: เปรียบเทียบกับเคสที่ 1 จะเห็นว่าสายราในภาพนี้กว้างกว่ามาก บิดพับคล้ายริบบิ้น ไม่มีผนังกั้น และแตกกิ่งออกในแนวตั้งฉากประมาณ 90 องศา (ตามลูกศรชี้)',
      correctExplainEn:
        'Correct! The tissue section displays classic broad, folded, ribbon-like non-septate (pauciseptate) hyphae with irregular ~90° right-angle branching.',
      correctExplainTh:
        'ถูกต้อง! ภาพชิ้นเนื้อแสดงสายราขนาดกว้างคล้ายริบบิ้น ไม่มีผนังกั้น (pauciseptate) และแตกกิ่งไม่เป็นระเบียบเป็นมุมฉาก ~90°',
      choices: [
        {
          id: 'broad_ribbon_90',
          label: 'Broad, ribbon-like non-septate (pauciseptate) hyphae with ~90° right-angle branching',
          isCorrect: true,
          wrongFeedback: '',
          wrongFeedbackTh: '',
        },
        {
          id: 'uniform_septate_45',
          label: 'Uniform, narrow septate hyphae with acute 45° dichotomous branching',
          isCorrect: false,
          wrongFeedback:
            'Look closely at the width and branching angle — unlike Case 1, these hyphae are broad, irregular, folded ribbons lacking septa and branching near 90°.',
          wrongFeedbackTh:
            'ลองสังเกตความกว้างและมุมแตกกิ่งอีกครั้ง — ต่างจากเคส 1 สายราในภาพนี้กว้างแบนคล้ายริบบิ้น ไม่มีผนังกั้น และแตกกิ่งมุมฉาก ~90°',
        },
        {
          id: 'encapsulated_yeasts',
          label: 'Narrow-based budding yeasts surrounded by wide clear halos',
          isCorrect: false,
          wrongFeedback:
            'Not quite — encapsulated budding yeasts with clear halos are seen in CSF India ink stains, whereas this tissue biopsy shows broad filamentous hyphae.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — ยีสต์แตกหน่อที่มีวงแหวนใสพบในการย้อม India ink ของน้ำไขสันหลัง ไม่ใช่สายรากว้างในชิ้นเนื้อนี้',
        },
        {
          id: 'cigar_yeasts',
          label: 'Cigar-shaped budding yeasts with asteroid bodies',
          isCorrect: false,
          wrongFeedback:
            'Not quite — cigar-shaped yeasts are characteristic of subcutaneous sporotrichosis, not broad ribbon-like angioinvasive hyphae.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — ยีสต์รูปร่างคล้ายซิการ์พบในโรค sporotrichosis ไม่ใช่สายราแบนกว้างลักษณะนี้',
        },
      ],
    },
    diagnosisQuestion: {
      heading: 'STEP 2: SELECT THE CLINICAL DIAGNOSIS',
      promptEn:
        'Given the patient’s AML, diabetes mellitus, painful gingival ulceration, and broad ribbon-like non-septate hyphae with ~90° branching, what is the diagnosis?',
      promptTh:
        'จากประวัติผู้ป่วย AML ร่วมกับเบาหวาน แผลเจ็บที่เหงือก และสายรากว้างคล้ายริบบิ้นไร้ผนังกั้นแตกกิ่งมุมฉาก ~90° ข้อใดคือการวินิจฉัยที่ถูกต้อง?',
      beginnerClueEn:
        'Uncontrolled diabetes mellitus and hematologic malignancy (such as AML) are classic risk factors for aggressive angioinvasive molds (e.g., Rhizopus, Mucor) with broad pauciseptate ~90° hyphae.',
      beginnerClueTh:
        'คำใบ้: โรคเบาหวานและมะเร็งเม็ดเลือดขาว (AML) เป็นปัจจัยเสี่ยงสำคัญของเชื้อราที่ลุกลามหลอดเลือดอย่างรุนแรง (เช่น Rhizopus, Mucor) ที่มีสายรากว้างไร้ผนังกั้นแตกกิ่งมุมฉาก ~90°',
      solvedTitle: 'CASE 2 CONFIRMED: MUCORMYCOSIS (MUCORALES)',
      solvedBodyEn:
        'Outstanding diagnosis! Mucorales (e.g., Rhizopus, Mucor, Lichtheimia) cause rapidly progressive, angioinvasive mucormycosis in patients with diabetes mellitus or hematologic malignancies like AML. Broad, ribbon-like pauciseptate hyphae with ~90° right-angle branching distinguish it from Aspergillus spp.',
      solvedBodyTh:
        'วินิจฉัยถูกต้อง! เชื้อราในกลุ่ม Mucorales ก่อโรค mucormycosis ที่ลุกลามหลอดเลือดอย่างรวดเร็วในผู้ป่วยเบาหวานหรือมะเร็งเม็ดเลือดขาว AML โดยมีสายรากว้างคล้ายริบบิ้นไร้ผนังกั้นและแตกกิ่งมุมฉาก ~90° เป็นจุดแยกสำคัญจาก Aspergillus spp.',
      choices: [
        {
          id: 'mucorales',
          label: 'Mucorales / Mucormycosis',
          italic: true,
          isCorrect: true,
          wrongFeedback: '',
          wrongFeedbackTh: '',
        },
        {
          id: 'aspergillus',
          label: 'Aspergillus spp.',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — Aspergillus spp. forms uniform, narrow septate hyphae with acute 45° dichotomous branching, not broad ribbon-like non-septate hyphae with ~90° branches.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — Aspergillus spp. มีสายราผนังกั้นขนาดสม่ำเสมอแตกกิ่งมุมแหลม 45° ไม่ใช่สายรากว้างคล้ายริบบิ้นไร้ผนังกั้นแตกกิ่งมุมฉาก 90°',
        },
        {
          id: 'trichophyton',
          label: 'Trichophyton rubrum',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — Trichophyton rubrum is a superficial dermatophyte restricted to keratinized skin, hair, and nails, not an angioinvasive oral/systemic pathogen.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — Trichophyton rubrum เป็นรากลากที่ติดเชื้อเฉพาะผิวหนังชั้นนอก ผม และเล็บ ไม่ลุกลามเนื้อเยื่อลึกหรือกระแสเลือด',
        },
        {
          id: 'sporothrix',
          label: 'Sporothrix schenckii',
          italic: true,
          isCorrect: false,
          wrongFeedback:
            'Not quite — Sporothrix schenckii is a thermally dimorphic subcutaneous fungus (cigar-shaped yeasts in tissue) typically acquired from rose thorns or soil.',
          wrongFeedbackTh:
            'ยังไม่ถูกต้อง — Sporothrix schenckii เป็นราสองรูปที่ก่อโรคใต้ผิวหนัง (พบยีสต์รูปซิการ์ในเนื้อเยื่อ) ไม่ใช่สายรากว้างไร้ผนังกั้น',
        },
      ],
    },
  },
];
