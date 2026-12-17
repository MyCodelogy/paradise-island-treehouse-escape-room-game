export type SystemicPathogenId =
  | 'histoplasma'
  | 'blastomyces'
  | 'coccidioides'
  | 'paracoccidioides';

export interface SystemicPathogenInfo {
  id: SystemicPathogenId;
  scientificName: string;
  shortName: string;
  diseaseName: string;
  colorKey: 'mint' | 'hydrangea' | 'peach' | 'turquoise';
  accentHex: string;
  softHex: string;
  regionLabelEn: string;
  regionLabelTh: string;
  ecologyNoteEn: string;
  ecologyNoteTh: string;
  moldLabelEn: string;
  moldLabelTh: string;
  moldKeyFeatureEn: string;
  hostLabelEn: string;
  hostLabelTh: string;
  hostKeyFeatureEn: string;
  hostClueNoNameEn: string;
  hostClueNoNameTh: string;
}

export interface PathogenesisStepData {
  stepNumber: 1 | 2 | 3 | 4;
  id: string;
  titleEn: string;
  titleTh: string;
  descEn: string;
  descTh: string;
  hintTh: string;
  badgeTag: string;
  colorKey: 'mint' | 'lime' | 'turquoise' | 'peach';
}

export interface ClinicalCaseVignette {
  id: string;
  caseNumber: number;
  correctPathogen: SystemicPathogenId;
  titleEn: string;
  titleTh: string;
  locationTag: string;
  exposureEn: string;
  symptomsEn: string;
  microscopyEn: string;
  clueEn: string;
  clueTh: string;
  explanationEn: string;
  explanationTh: string;
  thaiSummary: string;
}

export const SYSTEMIC_PATHOGENS: SystemicPathogenInfo[] = [
  {
    id: 'histoplasma',
    scientificName: 'Histoplasma capsulatum',
    shortName: 'H. capsulatum',
    diseaseName: 'Histoplasmosis',
    colorKey: 'mint',
    accentHex: '#249e74',
    softHex: '#d5f6e8',
    regionLabelEn: 'Thailand / SE Asia + Ohio & Mississippi River Valleys + Americas',
    regionLabelTh: 'ประเทศไทย / เอเชียตะวันออกเฉียงใต้ + ลุ่มแม่น้ำโอไฮโอ-มิสซิสซิปปี + อเมริกากลาง/ใต้',
    ecologyNoteEn:
      'Endemic in THAILAND (limestone bat caves & soils enriched with bat/bird guano) as well as the Ohio & Mississippi River Valleys and Central/South America! Remember: Histoplasmosis is an important endemic mycosis in Thailand.',
    ecologyNoteTh:
      'พบประจำถิ่นในประเทศไทย (ถ้ำหินปูนที่มีค้างคาวและมูลค้างคาว/มูลนก) รวมถึงลุ่มแม่น้ำโอไฮโอ-มิสซิสซิปปี และอเมริกากลาง/ใต้',
    moldLabelEn: 'Tuberculate macroconidia & microconidia',
    moldLabelTh: 'มาโครโคนิเดียผิวหนาม (tuberculate macroconidia) และไมโครโคนิเดีย',
    moldKeyFeatureEn: 'Spiky gear-like macroconidia + tiny round microconidia on septate hyphae',
    hostLabelEn: 'Small intracellular oval budding yeasts inside macrophages',
    hostLabelTh: 'ยีสต์รูปไข่ขนาดเล็กแตกหน่ออยู่ภายในเซลล์แมคโครฟาจ',
    hostKeyFeatureEn: 'Tiny 2–4 µm oval budding yeasts clustered within host macrophages',
    hostClueNoNameEn: 'Small (2–4 µm) oval narrow-based budding yeasts clustered inside macrophages',
    hostClueNoNameTh: 'ยีสต์รูปไข่ขนาดเล็กมาก (2–4 µm) แตกหน่อคอดแคบ อัดแน่นอยู่ในแมคโครฟาจ',
  },
  {
    id: 'blastomyces',
    scientificName: 'Blastomyces dermatitidis',
    shortName: 'B. dermatitidis',
    diseaseName: 'Blastomycosis',
    colorKey: 'hydrangea',
    accentHex: '#4f7be0',
    softHex: '#dce8ff',
    regionLabelEn: 'Great Lakes, Ohio & Mississippi Valleys, St. Lawrence Seaway',
    regionLabelTh: 'เกรตเลกส์ ลุ่มแม่น้ำโอไฮโอ-มิสซิสซิปปี และเซนต์ลอว์เรนซ์ (อเมริกาเหนือ)',
    ecologyNoteEn:
      'Thrives in moist, acidic soils rich in decaying wood and organic riverfront debris across the Great Lakes, Ohio & Mississippi River Valleys, and St. Lawrence Seaway.',
    ecologyNoteTh:
      'พบในดินชื้นที่เป็นกรดและมีเศษไม้ผุพังตามริมแม่น้ำและทะเลสาบในแถบเกรตเลกส์และอเมริกาเหนือ',
    moldLabelEn: 'Septate hyphae with single "lollipop" conidia',
    moldLabelTh: 'สายราที่มีผนังกั้นและโคนิเดียเดี่ยวทรงอมยิ้ม ("lollipop" conidia)',
    moldKeyFeatureEn: 'Round-to-oval single conidia perched on short lateral conidiophores',
    hostLabelEn: 'Large thick-walled yeast with a single broad-based bud',
    hostLabelTh: 'ยีสต์ผนังหนาขนาดใหญ่ แตกหน่อฐานกว้าง (broad-based bud)',
    hostKeyFeatureEn: '8–15 µm refractile thick-walled yeast forming a classic figure-8 broad-based bud',
    hostClueNoNameEn: 'Large (8–15 µm) thick-walled refractile yeast with a single broad-based bud',
    hostClueNoNameTh: 'ยีสต์ขนาดใหญ่ผนังหนา แตกหน่อเดี่ยวที่มีฐานเชื่อมต่อกว้าง (broad-based budding)',
  },
  {
    id: 'coccidioides',
    scientificName: 'Coccidioides immitis / posadasii',
    shortName: 'C. immitis / posadasii',
    diseaseName: 'Coccidioidomycosis',
    colorKey: 'peach',
    accentHex: '#d95f76',
    softHex: '#ffe0e7',
    regionLabelEn: 'Southwestern US (Sonoran Desert / CA Central Valley) & Northern Mexico',
    regionLabelTh: 'ตะวันตกเฉียงใต้ของสหรัฐฯ (ทะเลทรายโซโนรัน / แคลิฟอร์เนีย) และตอนเหนือของเม็กซิโก',
    ecologyNoteEn:
      'Endemic to arid, alkaline desert soils of the Southwestern US (Sonoran Desert, California Central Valley) and Northern Mexico; dust storms and excavation aerosolize arthroconidia ("Valley Fever").',
    ecologyNoteTh:
      'พบในดินทะเลทรายที่เป็นด่างแถบตะวันตกเฉียงใต้ของสหรัฐฯ และเม็กซิโกตอนเหนือ พายุฝุ่นทำให้สปอร์ฟุ้งกระจาย ("Valley Fever")',
    moldLabelEn: 'Alternating barrel-shaped arthroconidia',
    moldLabelTh: 'อาร์โทรโคนิเดียทรงถังเบียร์สลับกับเซลล์ว่าง (barrel-shaped arthroconidia)',
    moldKeyFeatureEn: 'Thick-walled barrel-shaped arthroconidia alternating with empty disjunctor cells',
    hostLabelEn: 'Large thick-walled spherule packed with endospores',
    hostLabelTh: 'สเฟียรูลผนังหนาขนาดใหญ่ บรรจุเอนโดสปอร์จำนวนมากภายใน',
    hostKeyFeatureEn: 'Giant 30–80 µm thick-walled spherule filled with dozens of internal endospores',
    hostClueNoNameEn: 'Large (30–80 µm) thick-walled spherule tightly packed with internal endospores',
    hostClueNoNameTh: 'ถุงกลมผนังหนาขนาดใหญ่ (spherule) อัดแน่นด้วยเอนโดสปอร์จำนวนมากภายใน',
  },
  {
    id: 'paracoccidioides',
    scientificName: 'Paracoccidioides brasiliensis / lutzii',
    shortName: 'P. brasiliensis / lutzii',
    diseaseName: 'Paracoccidioidomycosis',
    colorKey: 'turquoise',
    accentHex: '#1d93a1',
    softHex: '#d4f4f7',
    regionLabelEn: 'South & Central America (Brazil, Colombia, Venezuela, Argentina)',
    regionLabelTh: 'อเมริกาใต้และอเมริกากลาง (บราซิล โคลอมเบีย เวเนซุเอลา อาร์เจนตินา)',
    ecologyNoteEn:
      'Endemic to humid subtropical and tropical agricultural soils across South & Central America (especially Brazil, Colombia, Venezuela, and Argentina), often linked to coffee and tobacco farming.',
    ecologyNoteTh:
      'พบในดินเกษตรกรรมเขตร้อนชื้นในอเมริกาใต้และอเมริกากลาง (บราซิล โคลอมเบีย เวเนซุเอลา อาร์เจนตินา) โดยเฉพาะเกษตรกรไร่กาแฟ',
    moldLabelEn: 'Septate hyphae with slender conidia',
    moldLabelTh: 'สายรามีผนังกั้นพร้อมโคนิเดียเรียวยาว (slender conidia)',
    moldKeyFeatureEn: 'Fine septate hyphae bearing slender oval/pyriform conidia and chlamydoconidia',
    hostLabelEn: 'Large multipolar budding yeast ("pilot\'s wheel" / "Mickey Mouse")',
    hostLabelTh: 'ยีสต์แตกหน่อหลายทิศทางรอบเซลล์แม่ทรงพวงมาลัยเรือ ("pilot\'s wheel")',
    hostKeyFeatureEn: 'Mother yeast surrounded by multiple narrow-necked buds resembling a ship\'s wheel',
    hostClueNoNameEn: 'Large multipolar budding yeast ("pilot\'s wheel" / "Mickey Mouse" narrow-necked buds)',
    hostClueNoNameTh: 'ยีสต์ขนาดใหญ่แตกหน่อหลายจุดรอบเซลล์แม่ คล้ายพวงมาลัยเรือ ("pilot\'s wheel") หรือหูมิกกี้เมาส์',
  },
];

export const PATHOGEN_BY_ID: Record<SystemicPathogenId, SystemicPathogenInfo> = {
  histoplasma: SYSTEMIC_PATHOGENS[0],
  blastomyces: SYSTEMIC_PATHOGENS[1],
  coccidioides: SYSTEMIC_PATHOGENS[2],
  paracoccidioides: SYSTEMIC_PATHOGENS[3],
};

export const PATHOGENESIS_STEPS: PathogenesisStepData[] = [
  {
    stepNumber: 1,
    id: 'step_aerosol',
    titleEn: 'Soil Disruption & Aerosolization',
    titleTh: 'การรบกวนดินและการฟุ้งกระจายของสปอร์',
    descEn: 'Conidia or arthroconidia from the 25°C environmental mold phase become airborne.',
    descTh: 'โคนิเดียหรืออาร์โทรโคนิเดียจากระยะราในสิ่งแวดล้อม (25°C) ฟุ้งกระจายขึ้นสู่อากาศ',
    hintTh: 'การรบกวนดินทำให้สปอร์ (25°C) ฟุ้งกระจายขึ้นสู่อากาศ',
    badgeTag: '25°C Environment',
    colorKey: 'mint',
  },
  {
    stepNumber: 2,
    id: 'step_inhalation',
    titleEn: 'Pulmonary Inhalation',
    titleTh: 'การสูดหายใจเข้าสู่ปอด',
    descEn: 'Infectious spores are inhaled deep into the terminal bronchioles and alveoli.',
    descTh: 'สปอร์ก่อโรคถูกสูดหายใจลึกเข้าไปจนถึงหลอดลมฝอยส่วนปลายและถุงลมปอด',
    hintTh: 'สปอร์ถูกสูดหายใจเข้าสู่หลอดลมฝอยและถุงลมปอด',
    badgeTag: 'Respiratory Route',
    colorKey: 'lime',
  },
  {
    stepNumber: 3,
    id: 'step_thermal_switch',
    titleEn: 'Thermal Switch (37°C) & Primary Lung Infection',
    titleTh: 'การเปลี่ยนรูปที่อุณหภูมิร่างกาย (37°C) และการติดเชื้อปอดระยะแรก',
    descEn: 'Body temperature triggers conversion into the parasitic yeast or spherule form, establishing primary pulmonary infection.',
    descTh: 'อุณหภูมิร่างกาย 37°C กระตุ้นให้ราเปลี่ยนเป็นระยะยีสต์หรือสเฟียรูล ก่อการติดเชื้อที่ปอด',
    hintTh: 'อุณหภูมิร่างกายกระตุ้นให้เปลี่ยนเป็นยีสต์/สเฟอรูล ก่อโรคปอดระยะแรก',
    badgeTag: '25°C → 37°C Switch',
    colorKey: 'turquoise',
  },
  {
    stepNumber: 4,
    id: 'step_dissemination',
    titleEn: 'Lymphohematogenous Dissemination',
    titleTh: 'การแพร่กระจายผ่านกระแสเลือดและน้ำเหลือง',
    descEn: 'Fungal cells spread via macrophages/bloodstream from the lungs to internal organs (liver, spleen, bone, skin, or CNS) in susceptible hosts.',
    descTh: 'เชื้อแพร่กระจายผ่านแมคโครฟาจและกระแสเลือดจากปอดไปยังอวัยวะภายใน (ตับ ม้าม กระดูก ผิวหนัง หรือระบบประสาท)',
    hintTh: 'เชื้อแพร่กระจายผ่านกระแสเลือดและน้ำเหลืองสู่อวัยวะภายใน',
    badgeTag: 'Systemic Spread',
    colorKey: 'peach',
  },
];

export const CLINICAL_VIGNETTES: ClinicalCaseVignette[] = [
  {
    id: 'case_histoplasma',
    caseNumber: 1,
    correctPathogen: 'histoplasma',
    titleEn: 'Case 1: Southern Thailand Limestone Cave Explorer',
    titleTh: 'กรณีศึกษาที่ 1: นักสำรวจถ้ำหินปูนในภาคใต้ของประเทศไทย',
    locationTag: 'Krabi / Phang Nga, Thailand',
    exposureEn:
      'A 34-year-old spelunker returns from mapping a damp limestone bat cave in Southern Thailand coated in bat guano.',
    symptomsEn:
      'Develops persistent fever, dry cough, mediastinal lymphadenopathy, and mild hepatosplenomegaly 2 weeks later.',
    microscopyEn:
      'Bone marrow & BAL Wright-Giemsa smear reveals numerous tiny (2–4 µm) oval budding yeasts clustered INSIDE macrophages.',
    clueEn:
      'Think of Thailand limestone bat caves + bird/bat guano + tiny intracellular yeasts packed inside macrophages (25°C mold forms spiky tuberculate macroconidia).',
    clueTh:
      'คำใบ้: ถ้ำหินปูนที่มีค้างคาวในประเทศไทย + มูลค้างคาว + ยีสต์รูปไข่ขนาดเล็กมากอัดแน่นอยู่ภายในแมคโครฟาจ',
    explanationEn:
      'Histoplasma capsulatum is endemic in Thailand (especially limestone bat caves with guano) as well as the Ohio/Mississippi River Valleys. At 37°C it survives as tiny intracellular oval yeasts inside macrophages.',
    explanationTh:
      'Histoplasma capsulatum เป็นเชื้อราประจำถิ่นในประเทศไทย (โดยเฉพาะถ้ำค้างคาวที่มีมูลค้างคาว) ที่อุณหภูมิ 37°C จะพบเป็นยีสต์ขนาดเล็กภายในเซลล์แมคโครฟาจ',
    thaiSummary:
      'นักสำรวจถ้ำอายุ 34 ปี เข้าไปสำรวจถ้ำหินปูนที่มีค้างคาวในภาคใต้ของไทย มีไข้ ไอแห้ง ต่อมน้ำเหลืองขั้วปอดโต ตับม้ามโต ย้อมเสมหะพบยีสต์รูปไข่ขนาดเล็ก 2–4 µm อยู่ภายในแมคโครฟาจ',
  },
  {
    id: 'case_blastomyces',
    caseNumber: 2,
    correctPathogen: 'blastomyces',
    titleEn: 'Case 2: Great Lakes River Guide with Lung & Skin Lesions',
    titleTh: 'กรณีศึกษาที่ 2: ไกด์พายเรือแถบเกรตเลกส์ที่มีแผลผิวหนังและปอดอักเสบ',
    locationTag: 'Wisconsin / Great Lakes, North America',
    exposureEn:
      'A 46-year-old canoe guide spent autumn clearing damp decaying timber along a wooded river near the Great Lakes.',
    symptomsEn:
      'Presents with chronic productive cough, low-grade fever, and painless crusted verrucous plaques on his forearm.',
    microscopyEn:
      'KOH prep of sputum and skin biopsy shows large (10–14 µm), thick-walled refractile yeasts with a single BROAD-BASED bud.',
    clueEn:
      'Great Lakes / Ohio-Mississippi decaying wood soil + pulmonary & verrucous skin disease + large thick-walled yeast with a single broad-based bud ("figure-8").',
    clueTh:
      'คำใบ้: ดินชื้นและไม้ผุแถบเกรตเลกส์ + ปอดอักเสบร่วมกับผื่นหูดที่ผิวหนัง + ยีสต์ผนังหนาขนาดใหญ่แตกหน่อฐานกว้าง',
    explanationEn:
      'Blastomyces dermatitidis inhabits moist wood-rich soils of the Great Lakes and Ohio/Mississippi Valleys. Its hallmark 37°C tissue form is a large thick-walled yeast with a single broad-based bud.',
    explanationTh:
      'Blastomyces dermatitidis พบในดินชื้นและไม้ผุแถบเกรตเลกส์ เอกลักษณ์ที่ 37°C คือยีสต์ผนังหนาขนาดใหญ่ที่แตกหน่อฐานกว้าง (broad-based budding)',
    thaiSummary:
      'ไกด์พายเรืออายุ 46 ปีในแถบเกรตเลกส์ ทำงานเคลียร์ไม้ผุริมแม่น้ำ มีอาการไอเรื้อรัง ไข้ต่ำ และผื่นหนาคล้ายหูดที่แขน ตรวจ KOH พบยีสต์ผนังหนาขนาดใหญ่แตกหน่อฐานกว้าง',
  },
  {
    id: 'case_coccidioides',
    caseNumber: 3,
    correctPathogen: 'coccidioides',
    titleEn: 'Case 3: Sonoran Desert Archaeologist After a Dust Storm',
    titleTh: 'กรณีศึกษาที่ 3: นักโบราณคดีในทะเลทรายโซโนรันหลังพายุฝุ่น',
    locationTag: 'Arizona / Sonoran Desert, SW USA',
    exposureEn:
      'A 29-year-old field archaeologist excavated dry desert trenches in Arizona shortly after a severe wind and dust storm.',
    symptomsEn:
      'Develops acute fever, chest pain, painful red nodules on both shins (erythema nodosum), and ankle arthralgia ("Desert Rheumatism").',
    microscopyEn:
      'Sputum cytology demonstrates giant (50 µm) thick-walled SPHERULES densely packed with numerous internal ENDOSPORES.',
    clueEn:
      'Southwestern US desert dust storm ("Valley Fever") + erythema nodosum + giant thick-walled spherule filled with endospores (25°C mold forms barrel-shaped arthroconidia).',
    clueTh:
      'คำใบ้: พายุฝุ่นในทะเลทรายโซโนรัน (Valley Fever) + ตุ่มแดงเจ็บที่หน้าแข้ง + สเฟียรูลผนังหนาขนาดใหญ่ที่บรรจุเอนโดสปอร์เต็มภายใน',
    explanationEn:
      'Coccidioides immitis / posadasii is endemic to the Southwestern US and Northern Mexico. Inhaled barrel-shaped arthroconidia transform at 37°C into giant thick-walled spherules packed with endospores.',
    explanationTh:
      'Coccidioides immitis / posadasii พบในทะเลทรายสหรัฐฯ ตะวันตกเฉียงใต้ เมื่อสูดอาร์โทรโคนิเดียเข้าไปจะเปลี่ยนเป็นสเฟียรูลขนาดใหญ่บรรจุเอนโดสปอร์ที่ 37°C',
    thaiSummary:
      'นักโบราณคดีอายุ 29 ปี ขุดค้นในทะเลทรายแอริโซนาหลังพายุฝุ่น มีไข้ เจ็บหน้าอก ตุ่มแดงเจ็บที่หน้าแข้ง (erythema nodosum) และปวดข้อ ตรวจเสมหะพบสเฟียรูลผนังหนาขนาดใหญ่บรรจุเอนโดสปอร์จำนวนมาก',
  },
  {
    id: 'case_paracoccidioides',
    caseNumber: 4,
    correctPathogen: 'paracoccidioides',
    titleEn: 'Case 4: Brazilian Coffee Farmer with Oral Mucosal Ulcers',
    titleTh: 'กรณีศึกษาที่ 4: เกษตรกรไร่กาแฟในบราซิลที่มีแผลในช่องปากและปอดเรื้อรัง',
    locationTag: 'Minas Gerais, Brazil (South America)',
    exposureEn:
      'A 52-year-old rural coffee farmer from southeastern Brazil works daily in humid tropical plantation soil.',
    symptomsEn:
      'Presents with chronic cough, weight loss, cervical lymphadenopathy, and painful granular mulberry-like ulcers on the gums and palate.',
    microscopyEn:
      'Scraping of the oral ulcer shows large thick-walled mother yeasts surrounded by multiple narrow-necked buds ("pilot\'s wheel" / "Mickey Mouse").',
    clueEn:
      'South & Central America rural agriculture (Brazil) + pulmonary & painful oral mucosal ulcers + multipolar budding yeast resembling a ship\'s pilot wheel.',
    clueTh:
      'คำใบ้: เกษตรกรไร่กาแฟในบราซิล (อเมริกาใต้) + แผลเรื้อรังในช่องปากและปอด + ยีสต์แตกหน่อหลายทิศทางทรงพวงมาลัยเรือ ("pilot\'s wheel")',
    explanationEn:
      'Paracoccidioides brasiliensis / lutzii is endemic to South & Central America. Chronic infection classically produces pulmonary infiltrates and oral/nasal mucosal ulcers with characteristic "pilot\'s wheel" multipolar budding yeasts.',
    explanationTh:
      'Paracoccidioides brasiliensis / lutzii พบในอเมริกาใต้และอเมริกากลาง ก่อโรคปอดเรื้อรังและแผลในเยื่อบุช่องปาก พบยีสต์แตกหน่อหลายทิศทางคล้ายพวงมาลัยเรือ ("pilot\'s wheel")',
    thaiSummary:
      'เกษตรกรไร่กาแฟอายุ 52 ปีในบราซิล มีอาการไอเรื้อรัง น้ำหนักลด ต่อมน้ำเหลืองที่คอโต และแผลเรื้อรังในช่องปาก ขูดแผลตรวจพบยีสต์ขนาดใหญ่แตกหน่อหลายทิศทางคล้ายพวงมาลัยเรือ',
  },
];
