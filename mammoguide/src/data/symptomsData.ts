export type Severity = 'high' | 'medium' | 'low';

export interface Specialist {
  type: string;
  reason: string;
  expertise: string;
}

export interface SymptomData {
  id: string;
  name: string;
  severity: Severity;
  emoji: string;
  shortDesc: string;
  description: string;
  whyItMatters: string;
  whatToLookFor: string[];
  recommendedActions: string[];
  screeningMethods: string[];
  specialists: Specialist[];
  galleryImages: { url: string; caption: string }[];
  screeningLevel: 'self' | 'clinical' | 'mammography';
}

export const symptomsData: SymptomData[] = [
  // HIGH PRIORITY
  {
    id: 'breast-lump',
    name: 'Breast Lump',
    severity: 'high',
    emoji: '🔴',
    shortDesc: 'A hard or irregular mass felt in breast tissue.',
    description: 'A breast lump is an abnormal mass or growth in the breast tissue. While many lumps are benign (cysts or fibroadenomas), any new lump must be evaluated promptly by a healthcare professional to rule out malignancy.',
    whyItMatters: 'One of the most common and significant warning signs of breast cancer. Early detection dramatically improves treatment outcomes and survival rates.',
    whatToLookFor: [
      'Hard, firm lump that feels different from surrounding tissue',
      'Irregular or asymmetric shape',
      'Lump that does not move freely',
      'Lump that persists through the menstrual cycle',
      'Painless or mildly painful mass',
    ],
    recommendedActions: [
      'Schedule an appointment with your doctor immediately',
      'Do not delay — early diagnosis is critical',
      'Perform regular monthly self-breast examinations',
      'Get a clinical breast examination and imaging',
    ],
    screeningMethods: ['Clinical Breast Examination', 'Mammography', 'Ultrasound', 'Biopsy if indicated'],
    specialists: [
      { type: 'Breast Surgeon', reason: 'Specializes in diagnosis and treatment of breast conditions', expertise: 'Surgical evaluation, biopsy, lumpectomy' },
      { type: 'Oncologist', reason: 'Cancer specialist for further evaluation if malignancy suspected', expertise: 'Cancer staging, treatment planning' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&q=80', caption: 'Hospital mammography unit — primary screening facility for detecting breast lumps' },
      { url: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&q=80', caption: 'Breast care centre with advanced imaging equipment for lump evaluation' },
      { url: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=800&q=80', caption: 'Radiology department at a certified cancer screening hospital' },
    ],
    screeningLevel: 'mammography',
  },
  {
    id: 'underarm-lump',
    name: 'Underarm Lump',
    severity: 'high',
    emoji: '🔴',
    shortDesc: 'Swollen lymph nodes or mass in the axillary region.',
    description: 'A lump in the underarm (axillary) area may indicate swollen lymph nodes, which can be a sign that breast cancer is spreading to the lymphatic system. This requires urgent evaluation.',
    whyItMatters: 'Lymph node involvement indicates the cancer may have spread beyond the breast, making early detection and treatment critically important.',
    whatToLookFor: [
      'Swollen, firm lump under the arm',
      'Tenderness or discomfort in the armpit',
      'Lump that persists for more than 2 weeks',
      'Multiple enlarged nodes',
    ],
    recommendedActions: [
      'Consult an oncologist immediately',
      'Request lymph node biopsy if recommended',
      'Get a full breast imaging study',
    ],
    screeningMethods: ['Axillary Ultrasound', 'MRI', 'Lymph Node Biopsy', 'PET Scan'],
    specialists: [
      { type: 'Oncologist', reason: 'Evaluates lymph node involvement and cancer spread', expertise: 'Lymphatic staging, chemotherapy' },
      { type: 'Breast Specialist', reason: 'Assesses relationship between breast and axillary nodes', expertise: 'Breast imaging, sentinel node biopsy' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&q=80', caption: 'Oncology department at hospital — specialist consultation for underarm lump' },
      { url: 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=800&q=80', caption: 'Hospital axillary ultrasound suite for lymph node biopsy and staging' },
    ],
    screeningLevel: 'mammography',
  },
  {
    id: 'skin-dimpling',
    name: 'Skin Dimpling',
    severity: 'high',
    emoji: '🔴',
    shortDesc: 'Puckering or orange-peel texture on breast skin.',
    description: 'Skin dimpling or puckering on the breast resembles the texture of an orange peel ("peau d\'orange") and may indicate a tumor beneath pulling on the skin ligaments or lymphatic blockage.',
    whyItMatters: 'This appearance is a classic sign of inflammatory breast cancer or locally advanced breast cancer — both require immediate specialist evaluation.',
    whatToLookFor: [
      'Orange-peel texture on breast skin',
      'Dimples or puckers visible when raising arms',
      'Skin indentation that does not resolve',
      'Skin appears thickened or leathery',
    ],
    recommendedActions: [
      'See a breast specialist urgently',
      'Inflammatory breast cancer can progress rapidly — do not delay',
      'Request urgent mammogram and MRI',
    ],
    screeningMethods: ['Clinical Examination', 'Mammography', 'MRI', 'Skin Punch Biopsy'],
    specialists: [
      { type: 'Breast Specialist', reason: 'Experienced in recognizing inflammatory breast cancer signs', expertise: 'Breast imaging, skin biopsy' },
      { type: 'Oncologist', reason: 'Rapid treatment planning if cancer confirmed', expertise: 'Inflammatory cancer treatment protocols' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80', caption: 'Dermatology clinic skin assessment for breast dimpling and peau d\'orange texture' },
      { url: 'https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?w=800&q=80', caption: 'MRI scan ordered when skin dimpling is detected at hospital' },
    ],
    screeningLevel: 'mammography',
  },
  {
    id: 'nipple-inversion',
    name: 'Nipple Inversion',
    severity: 'high',
    emoji: '🔴',
    shortDesc: 'Newly inverted or retracted nipple.',
    description: 'A nipple that suddenly turns inward or becomes retracted — especially if it was not previously inverted — may indicate a tumor pulling on the tissue beneath the nipple.',
    whyItMatters: 'New nipple inversion can be a sign of an underlying tumor and should not be dismissed, particularly when accompanied by other symptoms.',
    whatToLookFor: [
      'Nipple that suddenly points inward',
      'Retraction occurring only on one side',
      'Nipple that cannot be everted manually',
      'Associated skin changes around the areola',
    ],
    recommendedActions: [
      'Consult a breast specialist promptly',
      'Document when the change first occurred',
      'Request mammography or ultrasound imaging',
    ],
    screeningMethods: ['Clinical Examination', 'Mammography', 'Ductogram', 'Ultrasound'],
    specialists: [
      { type: 'Breast Surgeon', reason: 'Evaluates structural changes in nipple and ducts', expertise: 'Duct exploration, surgical evaluation' },
      { type: 'Radiologist', reason: 'Performs specialized breast imaging', expertise: 'Ductography, MRI, ultrasound' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=800&q=80', caption: 'Breast specialist consultation at a hospital clinic for nipple inversion assessment' },
      { url: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=800&q=80', caption: 'Ductogram imaging to investigate newly inverted nipple' },
    ],
    screeningLevel: 'mammography',
  },
  {
    id: 'bloody-nipple-discharge',
    name: 'Bloody Nipple Discharge',
    severity: 'high',
    emoji: '🔴',
    shortDesc: 'Blood or dark discharge from the nipple.',
    description: 'Any bloody or dark brown discharge from the nipple — especially from only one breast and without squeezing — is a red flag requiring immediate medical evaluation.',
    whyItMatters: 'Bloody nipple discharge can be a sign of intraductal papilloma or, more seriously, breast cancer originating in the milk ducts.',
    whatToLookFor: [
      'Red, dark brown, or black discharge',
      'Discharge from a single duct or one breast',
      'Spontaneous discharge without squeezing',
      'Persistent discharge occurring over multiple days',
    ],
    recommendedActions: [
      'See a doctor without delay',
      'Do not squeeze the nipple repeatedly — it worsens the issue',
      'Note the color, consistency, and frequency',
    ],
    screeningMethods: ['Ductogram', 'Duct Excision Biopsy', 'Mammography', 'Ultrasound', 'MRI'],
    specialists: [
      { type: 'Breast Surgeon', reason: 'Performs duct exploration and excision biopsy', expertise: 'Microdochectomy, duct biopsy' },
      { type: 'Oncologist', reason: 'Rules out malignancy and plans treatment', expertise: 'Intraductal cancer diagnosis' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1504813184591-01572f98c85f?w=800&q=80', caption: 'Urgent consultation at breast care clinic for bloody nipple discharge' },
      { url: 'https://images.unsplash.com/photo-1666214280557-f1b5022eb634?w=800&q=80', caption: 'Hospital breast surgery unit for duct excision biopsy procedure' },
    ],
    screeningLevel: 'mammography',
  },

  // MEDIUM PRIORITY
  {
    id: 'breast-pain',
    name: 'Breast Pain',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Persistent or unexplained breast pain or tenderness.',
    description: 'While most breast pain is not cancer-related, persistent, unexplained, or one-sided pain that does not relate to your menstrual cycle warrants clinical evaluation.',
    whyItMatters: 'Non-cyclical breast pain lasting more than 2 weeks can sometimes indicate an underlying structural or hormonal condition requiring attention.',
    whatToLookFor: [
      'Pain that does not correlate with menstrual cycle',
      'One-sided persistent pain in a specific area',
      'Pain lasting more than 2 weeks continuously',
      'Pain associated with a palpable lump',
    ],
    recommendedActions: [
      'Track pain timing relative to your menstrual cycle',
      'Consult a gynecologist for evaluation',
      'Avoid self-medicating without professional guidance',
    ],
    screeningMethods: ['Clinical Breast Examination', 'Ultrasound', 'Mammography if over 35'],
    specialists: [
      { type: 'Gynecologist', reason: 'Evaluates hormonal causes of breast pain', expertise: 'Hormonal assessment, cyclical pain management' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=800&q=80', caption: 'Gynecology outpatient clinic consultation for persistent breast pain' },
      { url: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=800&q=80', caption: 'Breast ultrasound at hospital to evaluate unexplained pain' },
    ],
    screeningLevel: 'clinical',
  },
  {
    id: 'breast-shape-change',
    name: 'Change in Breast Shape',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Noticeable change in breast size, contour or shape.',
    description: 'Any new asymmetry, contour change, or distortion of the breast shape — especially when it develops without obvious cause — should be evaluated by a specialist.',
    whyItMatters: 'Shape changes can be caused by an underlying mass pulling or distorting breast tissue, which may not be palpable in early stages.',
    whatToLookFor: [
      'New asymmetry between breasts',
      'Change in contour visible when raising arms',
      'Flattening or indentation of one breast area',
      'Visible distortion when viewed from the side',
    ],
    recommendedActions: [
      'Perform monthly self-examination',
      'Get a clinical examination by a doctor',
      'Request imaging if change persists',
    ],
    screeningMethods: ['Clinical Examination', 'Mammography', 'Ultrasound'],
    specialists: [
      { type: 'Breast Specialist', reason: 'Assesses structural changes in breast tissue', expertise: 'Breast imaging, clinical evaluation' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=800&q=80', caption: 'Breast specialist clinic visit for change in breast shape or contour' },
      { url: 'https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?w=800&q=80', caption: 'Mammogram at screening center to investigate breast shape changes' },
    ],
    screeningLevel: 'clinical',
  },
  {
    id: 'nipple-discharge',
    name: 'Nipple Discharge',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Clear, milky or colored fluid from the nipple.',
    description: 'Non-bloody nipple discharge — clear, milky, yellow, or green — can be caused by hormonal changes, medications, or benign conditions, but persistent or spontaneous discharge should be evaluated.',
    whyItMatters: 'Persistent spontaneous discharge, especially from one breast or one duct, requires investigation to rule out underlying pathology.',
    whatToLookFor: [
      'Clear or colored discharge without squeezing',
      'Discharge from one specific duct or breast',
      'Discharge not related to breastfeeding',
      'Persistent discharge over multiple days',
    ],
    recommendedActions: [
      'See a doctor to determine the cause',
      'Note the color, consistency, and frequency',
      'Avoid repeatedly squeezing to check',
    ],
    screeningMethods: ['Clinical Examination', 'Ductogram', 'Ultrasound', 'Hormonal blood work'],
    specialists: [
      { type: 'Gynecologist', reason: 'Evaluates hormonal and benign causes of discharge', expertise: 'Hormonal workup, galactorrhea assessment' },
      { type: 'Breast Specialist', reason: 'Investigates duct-related causes', expertise: 'Ductography, duct excision biopsy' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80', caption: 'Women\'s health clinic examination for nipple discharge evaluation' },
      { url: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=800&q=80', caption: 'Hospital ductogram procedure to identify cause of nipple discharge' },
    ],
    screeningLevel: 'clinical',
  },
  {
    id: 'redness-warmth',
    name: 'Redness / Warmth',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Unexplained redness, warmth or skin discoloration of breast.',
    description: 'Redness and warmth of the breast skin can indicate infection (mastitis), but when persistent or not responding to antibiotics, it may signal inflammatory breast cancer — one of the most aggressive forms.',
    whyItMatters: 'Inflammatory breast cancer mimics infection and progresses rapidly. Recognition and treatment within days can be life-saving.',
    whatToLookFor: [
      'Red or pink discoloration over the breast',
      'Warm or hot skin to the touch',
      'Rapid onset of redness without injury',
      'No improvement after 7–10 days of antibiotics',
    ],
    recommendedActions: [
      'See a doctor for antibiotic course first',
      'If no improvement in 7–10 days, request urgent imaging',
      'Do not assume it is only an infection',
    ],
    screeningMethods: ['Clinical Examination', 'Mammography', 'Skin Biopsy', 'MRI'],
    specialists: [
      { type: 'Breast Specialist', reason: 'Differentiates between infection and inflammatory cancer', expertise: 'Inflammatory breast cancer diagnosis' },
      { type: 'Oncologist', reason: 'Urgent treatment planning if cancer is suspected', expertise: 'Inflammatory cancer management' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=800&q=80', caption: 'Hospital dermatology assessment for breast skin redness and warmth' },
      { url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80', caption: 'Inflammatory breast cancer evaluation at oncology centre' },
    ],
    screeningLevel: 'clinical',
  },
  {
    id: 'swelling',
    name: 'Swelling',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Unexplained swelling of part or all of the breast.',
    description: 'Swelling that is not related to injury or infection — especially when limited to one breast or one area — should be evaluated to rule out underlying pathology.',
    whyItMatters: 'Unexplained swelling can indicate fluid buildup, infection, or a tumor causing local tissue changes or lymphatic obstruction.',
    whatToLookFor: [
      'Swelling of the entire breast or a specific portion',
      'Swelling occurring without recent injury',
      'Asymmetric swelling compared to the other breast',
      'Swelling that worsens gradually over time',
    ],
    recommendedActions: [
      'Get a clinical exam to determine the cause',
      'Request ultrasound to differentiate fluid from a mass',
    ],
    screeningMethods: ['Ultrasound', 'Clinical Examination', 'Mammography'],
    specialists: [
      { type: 'Breast Specialist', reason: 'Assesses cause of swelling using imaging', expertise: 'Breast imaging, fluid aspiration' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1666214280557-f1b5022eb634?w=800&q=80', caption: 'Hospital breast care unit assessment for unexplained breast swelling' },
      { url: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=800&q=80', caption: 'Ultrasound scan at clinic to differentiate fluid from a solid mass' },
    ],
    screeningLevel: 'clinical',
  },
  {
    id: 'swollen-lymph-nodes',
    name: 'Swollen Lymph Nodes',
    severity: 'medium',
    emoji: '🟡',
    shortDesc: 'Enlarged nodes near breast, armpit or collarbone.',
    description: 'Swollen lymph nodes near the breast, under the arm, or above the collarbone can indicate the immune system is responding to an infection or, importantly, to breast cancer.',
    whyItMatters: 'Lymph nodes are the primary route breast cancer uses to spread through the body. Swelling in these areas alongside other breast symptoms requires immediate investigation.',
    whatToLookFor: [
      'Palpable nodes near the armpit',
      'Nodes above or below the collarbone',
      'Nodes that are firm, hard, or fixed in place',
      'Nodes persisting for more than 2 weeks',
    ],
    recommendedActions: [
      'See an oncologist for evaluation',
      'Request axillary ultrasound',
      'Do not delay if associated with other breast symptoms',
    ],
    screeningMethods: ['Axillary Ultrasound', 'Fine Needle Aspiration', 'MRI', 'PET Scan'],
    specialists: [
      { type: 'Oncologist', reason: 'Evaluates cancer spread through the lymphatic system', expertise: 'Lymph node staging, systemic treatment' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=800&q=80', caption: 'Nuclear medicine department — PET scan for staging swollen lymph nodes in breast cancer' },
      { url: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&q=80', caption: 'Hospital oncology ward — specialist evaluation of enlarged lymph nodes near collarbone and armpit' },
    ],
    screeningLevel: 'clinical',
  },

  // LOW PRIORITY
  {
    id: 'persistent-irritation',
    name: 'Persistent Breast Irritation',
    severity: 'low',
    emoji: '🟢',
    shortDesc: 'Ongoing skin irritation, itching or flaking on breast.',
    description: 'Persistent itching, scaling, flaking, or irritation of the breast skin or nipple area — particularly when it does not respond to topical treatments — warrants professional evaluation.',
    whyItMatters: "Paget's disease of the breast, a rare form of cancer, can present as persistent nipple or areola irritation that resembles eczema and is often initially dismissed.",
    whatToLookFor: [
      'Persistent itching of nipple or areola area',
      'Flaking or scaling skin around the nipple',
      'Skin that does not improve with moisturizer',
      'Burning sensation or sensitivity around the nipple',
    ],
    recommendedActions: [
      'See a dermatologist if no improvement after 2 weeks of treatment',
      "Get a breast specialist consult to rule out Paget's disease",
      'Do not self-treat with steroid creams without a proper diagnosis',
    ],
    screeningMethods: ['Clinical Examination', 'Nipple Skin Biopsy', 'Mammography'],
    specialists: [
      { type: 'Dermatologist', reason: 'Rules out skin conditions such as eczema or psoriasis', expertise: 'Skin biopsy, topical treatment protocols' },
      { type: 'Breast Specialist', reason: "Rules out Paget's disease of the breast", expertise: 'Nipple biopsy, breast imaging' },
    ],
    galleryImages: [
      { url: 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=800&q=80', caption: 'Dermatology clinic examination for persistent nipple or breast skin irritation' },
      { url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80', caption: 'Hospital biopsy unit for Paget\'s disease of the breast evaluation' },
    ],
    screeningLevel: 'self',
  },
];

export const severityConfig = {
  high: {
    label: 'High Priority',
    sectionTitle: 'High Priority Symptoms',
    bgSection: 'bg-red-50 dark:bg-red-900/10',
    border: 'border-red-200 dark:border-red-800',
    badge: 'red' as const,
    dot: 'bg-red-500',
    ring: 'ring-red-400',
    text: 'text-red-600 dark:text-red-400',
    cardBorder: 'border-red-300 dark:border-red-700',
    gradient: 'from-red-500 to-rose-500',
    icon: '🚨',
    description: 'These symptoms require immediate medical attention.',
  },
  medium: {
    label: 'Medium Priority',
    sectionTitle: 'Medium Priority Symptoms',
    bgSection: 'bg-yellow-50 dark:bg-yellow-900/10',
    border: 'border-yellow-200 dark:border-yellow-800',
    badge: 'yellow' as const,
    dot: 'bg-yellow-500',
    ring: 'ring-yellow-400',
    text: 'text-yellow-600 dark:text-yellow-400',
    cardBorder: 'border-yellow-300 dark:border-yellow-700',
    gradient: 'from-yellow-500 to-orange-400',
    icon: '⚠️',
    description: 'Consult a doctor if these symptoms persist.',
  },
  low: {
    label: 'Low Priority',
    sectionTitle: 'Low Priority Symptoms',
    bgSection: 'bg-emerald-50 dark:bg-emerald-900/10',
    border: 'border-emerald-200 dark:border-emerald-800',
    badge: 'emerald' as const,
    dot: 'bg-emerald-500',
    ring: 'ring-emerald-400',
    text: 'text-emerald-600 dark:text-emerald-400',
    cardBorder: 'border-emerald-300 dark:border-emerald-700',
    gradient: 'from-emerald-500 to-teal-500',
    icon: '✅',
    description: 'Monitor these symptoms and seek advice if they persist.',
  },
};

export const screeningFlowData = {
  self: {
    level: 1,
    label: 'Self Examination',
    color: 'bg-emerald-500',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
    borderColor: 'border-emerald-300 dark:border-emerald-700',
    steps: ['Monthly breast self-exam at home', 'Check for any lumps or changes', 'Report anything unusual to a doctor'],
  },
  clinical: {
    level: 2,
    label: 'Clinical Breast Examination',
    color: 'bg-yellow-500',
    textColor: 'text-yellow-700 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    borderColor: 'border-yellow-300 dark:border-yellow-700',
    steps: ['Annual visit to your doctor', 'Physician physically examines breast tissue', 'Ultrasound or mammogram if required'],
  },
  mammography: {
    level: 3,
    label: 'Advanced Screening',
    color: 'bg-red-500',
    textColor: 'text-red-700 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-900/20',
    borderColor: 'border-red-300 dark:border-red-700',
    steps: ['Urgent imaging required', 'Mammogram + Ultrasound performed', 'Biopsy if suspicious mass found', 'Oncology consultation scheduled'],
  },
};
