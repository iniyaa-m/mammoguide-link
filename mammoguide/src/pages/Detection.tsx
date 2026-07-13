import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronDown, ChevronUp, ArrowDown } from 'lucide-react';
import { Card, Badge, PageWrapper, SectionHeader } from '../components/ui';

const procedures = [
  {
    key: 'self_exam',
    emoji: '🤲',
    color: 'from-teal-500 to-emerald-400',
    age: '20+ years',
    frequency: 'Monthly',
    desc: 'A self-examination helps you become familiar with the normal look and feel of your breasts so you can notice any changes.',
    steps: [
      'Stand in front of a mirror with shoulders straight and arms on hips',
      'Look for any changes in size, shape, or symmetry',
      'Raise your arms and look for the same changes',
      'Lie down and feel each breast with the opposite hand',
      'Use the pads of your fingers in a circular motion covering the whole breast',
      'Also feel each armpit for lumps or thickening',
    ],
    videoId: 'self-exam',
  },
  {
    key: 'clinical_exam',
    emoji: '🩺',
    color: 'from-blue-500 to-teal-400',
    age: '25–39 years',
    frequency: 'Every 1–3 years',
    desc: 'A physical examination performed by a healthcare professional to detect lumps or other signs of breast disease.',
    steps: [
      'Schedule with your gynecologist or primary care physician',
      'Undress from the waist up and sit or lie on the exam table',
      'Doctor visually inspects breasts for any changes',
      'Doctor uses fingertips to examine breast tissue in all four quadrants',
      'Lymph nodes under armpits and near collar are checked',
      'Results and recommendations are discussed',
    ],
    videoId: 'clinical-exam',
  },
  {
    key: 'mammography',
    emoji: '📡',
    color: 'from-violet-500 to-blue-400',
    age: '40+ years',
    frequency: 'Annually or as recommended',
    desc: 'An X-ray picture of the breast used to look for early signs of breast cancer, often before symptoms appear.',
    steps: [
      'Do not wear deodorant, perfume, or powder on the day',
      'You will stand in front of a special X-ray machine',
      'The technologist positions your breast on a platform',
      'The breast is compressed with a paddle for a clear image',
      'Two images are taken from different angles',
      'Radiologist reviews and sends report to your doctor',
    ],
    videoId: 'mammography',
  },
  {
    key: 'ultrasound',
    emoji: '🔊',
    color: 'from-emerald-500 to-teal-400',
    age: 'All ages (as needed)',
    frequency: 'When recommended',
    desc: 'Uses sound waves to produce images of structures within the body; helps differentiate cysts from solid masses.',
    steps: [
      'No special preparation required',
      'You lie on an exam table and expose the breast area',
      'A gel is applied to the skin for better sound wave transmission',
      'A transducer is moved gently over the breast',
      'Images appear on a monitor in real time',
      'The procedure takes 15–30 minutes',
    ],
    videoId: 'ultrasound',
  },
  {
    key: 'mri',
    emoji: '🧲',
    color: 'from-orange-500 to-yellow-400',
    age: '30+ (high-risk women)',
    frequency: 'Annually (high risk)',
    desc: 'Uses powerful magnets and radio waves to create detailed images; recommended for high-risk individuals.',
    steps: [
      'Inform your doctor of any metal implants or claustrophobia',
      'You may receive contrast dye through an IV',
      'You lie face-down on a padded platform with openings for the breasts',
      'The platform slides into the MRI machine',
      'Remain still during imaging, which takes 30–60 minutes',
      'A radiologist analyzes the detailed images',
    ],
    videoId: 'mri',
  },
  {
    key: 'biopsy',
    emoji: '🔬',
    color: 'from-red-500 to-orange-400',
    age: 'Any age (when needed)',
    frequency: 'When suspicious area found',
    desc: 'Removal of a small amount of breast tissue for laboratory examination to determine if cancer cells are present.',
    steps: [
      'Local anesthesia is administered to numb the area',
      'A needle or small incision is used to remove tissue sample',
      'Several methods: core needle, vacuum-assisted, or surgical',
      'The procedure usually takes under an hour',
      'Tissue sample is sent to the pathology lab',
      'Results typically available within 3–5 business days',
    ],
    videoId: 'biopsy',
  },
];

const screeningFlow = [
  { label: 'Symptoms Detected', color: 'bg-red-500', desc: 'Identify potential warning signs' },
  { label: 'Risk Assessment', color: 'bg-orange-500', desc: 'AI-powered risk analysis' },
  { label: 'Low Risk → Self Exam', color: 'bg-teal-500', desc: 'Monthly self-examination' },
  { label: 'Medium Risk → Clinical Exam', color: 'bg-blue-500', desc: 'Professional clinical check' },
  { label: 'High Risk → Mammography', color: 'bg-violet-500', desc: 'X-ray imaging required' },
  { label: 'Ultrasound / MRI', color: 'bg-indigo-500', desc: 'Advanced imaging if needed' },
  { label: 'Biopsy (if required)', color: 'bg-red-600', desc: 'Tissue analysis for diagnosis' },
];

export default function Detection() {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <PageWrapper>
      <SectionHeader title={t('detection.title')} subtitle={t('detection.subtitle')} />

      {/* Screening Flow */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-14"
      >
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6 text-center">Screening Decision Flow</h2>
        <div className="max-w-sm mx-auto">
          {screeningFlow.map((step, i) => (
            <div key={i} className="flex flex-col items-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`w-full flex items-center gap-3 p-4 rounded-2xl text-white ${step.color} shadow-md`}
              >
                <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold text-sm">{step.label}</p>
                  <p className="text-xs opacity-80">{step.desc}</p>
                </div>
              </motion.div>
              {i < screeningFlow.length - 1 && (
                <div className="flex flex-col items-center py-1">
                  <ArrowDown size={20} className="text-slate-400" />
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.section>

      {/* Procedure Cards */}
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">All Detection Methods</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {procedures.map((proc, i) => {
          const isExpanded = expanded === proc.key;
          return (
            <motion.div
              key={proc.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${proc.color} flex items-center justify-center text-2xl shadow-md`}>
                      {proc.emoji}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-white">{t(`detection.${proc.key}`)}</h3>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="teal" className="text-xs">{proc.age}</Badge>
                        <Badge variant="slate" className="text-xs">{proc.frequency}</Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">{proc.desc}</p>

                <div className="flex gap-3">
                  <button
                    onClick={() => setExpanded(isExpanded ? null : proc.key)}
                    className="flex items-center gap-2 text-sm text-teal-700 dark:text-teal-400 font-medium hover:text-teal-800 transition-colors"
                  >
                    {t('detection.steps')}
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  <button className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium hover:text-blue-700 transition-colors ml-auto">
                    <Play size={14} />
                    {t('detection.watch_video')}
                  </button>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                        <ol className="space-y-2">
                          {proc.steps.map((step, si) => (
                            <li key={si} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-400">
                              <span className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                                {si + 1}
                              </span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </PageWrapper>
  );
}
