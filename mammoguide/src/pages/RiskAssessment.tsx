import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ChevronRight, ChevronLeft, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { Card, ProgressBar, PageWrapper, SectionHeader } from '../components/ui';
import { riskAPI } from '../lib/api';

export interface RiskData {
  age: string;
  familyHistory: string;
  bmi: string;
  smoking: string;
  alcohol: string;
  physicalActivity: string;
  symptoms: string[];
}

const initialData: RiskData = {
  age: '', familyHistory: 'no', bmi: '', smoking: 'no',
  alcohol: 'no', physicalActivity: 'moderate', symptoms: [],
};

const symptomList = ['breast_lump', 'underarm_lump', 'breast_pain', 'shape_change', 'redness', 'nipple_discharge', 'swelling'];
const steps = ['Personal Info', 'Lifestyle', 'Symptoms'];

const inputCls = 'w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all text-sm';

export default function RiskAssessment() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<RiskData>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof RiskData, val: string) => setData(prev => ({ ...prev, [key]: val }));
  const toggleSymptom = (sym: string) =>
    setData(prev => ({
      ...prev,
      symptoms: prev.symptoms.includes(sym) ? prev.symptoms.filter(s => s !== sym) : [...prev.symptoms, sym],
    }));

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await riskAPI.assess({
        age: parseInt(data.age),
        family_history: data.familyHistory === 'yes',
        bmi: parseFloat(data.bmi),
        smoking: data.smoking === 'yes',
        alcohol: data.alcohol === 'yes',
        physical_activity: data.physicalActivity,
        symptoms: data.symptoms,
      });
      navigate('/risk/results', { state: { result } });
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Assessment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const btnToggle = (val: string, current: string) =>
    `py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
      current === val
        ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400'
        : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:border-teal-300'
    }`;

  return (
    <PageWrapper className="max-w-2xl">
      <SectionHeader title={t('risk.title')} subtitle={t('risk.subtitle')} />

      <div className="mb-8">
        <div className="flex justify-between text-sm font-medium text-slate-600 dark:text-slate-400 mb-3">
          <span>{steps[step]}</span>
          <span>{step + 1} / {steps.length}</span>
        </div>
        <ProgressBar value={step + 1} max={steps.length} animated />
        <div className="flex gap-2 mt-3">
          {steps.map((s, i) => (
            <div key={s} className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium text-center transition-all ${
              i === step ? 'bg-teal-700 text-white' : i < step ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
            }`}>{s}</div>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-center gap-2 text-red-700 dark:text-red-400 text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div key="step0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Personal Information</h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('risk.age')}</label>
                  <input type="number" min="18" max="100" value={data.age} onChange={e => update('age', e.target.value)} placeholder="Enter your age" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('risk.bmi')}</label>
                  <input type="number" min="10" max="60" step="0.1" value={data.bmi} onChange={e => update('bmi', e.target.value)} placeholder="e.g., 22.5" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('risk.family_history')}</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[['yes', 'Yes'], ['no', 'No']].map(([v, l]) => (
                      <button key={v} onClick={() => update('familyHistory', v)} className={btnToggle(v, data.familyHistory)}>{l}</button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Lifestyle Factors</h2>
              <div className="space-y-5">
                {([['smoking', t('risk.smoking')], ['alcohol', t('risk.alcohol')]] as [keyof RiskData, string][]).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{label}</label>
                    <div className="grid grid-cols-2 gap-3">
                      {[['yes', 'Yes'], ['no', 'No']].map(([v, l]) => (
                        <button key={v} onClick={() => update(key, v)} className={btnToggle(v, data[key] as string)}>{l}</button>
                      ))}
                    </div>
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('risk.physical_activity')}</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['low', 'moderate', 'high'].map(v => (
                      <button key={v} onClick={() => update('physicalActivity', v)} className={`${btnToggle(v, data.physicalActivity)} capitalize`}>{v}</button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">{t('risk.symptoms_checklist')}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Select all symptoms you are currently experiencing</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {symptomList.map(sym => {
                  const checked = data.symptoms.includes(sym);
                  return (
                    <button key={sym} onClick={() => toggleSymptom(sym)}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        checked ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-slate-200 dark:border-slate-600 hover:border-teal-300'
                      }`}>
                      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 ${checked ? 'bg-teal-600 border-teal-600' : 'border-slate-300 dark:border-slate-500'}`}>
                        {checked && <CheckCircle2 size={14} className="text-white" />}
                      </div>
                      <span className={`text-sm font-medium ${checked ? 'text-teal-700 dark:text-teal-400' : 'text-slate-700 dark:text-slate-300'}`}>
                        {t(`symptoms.${sym}`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mt-6">
        <button onClick={() => setStep(s => s - 1)} disabled={step === 0}
          className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold disabled:opacity-40 hover:border-teal-400 transition-all">
          <ChevronLeft size={18} /> {t('common.back')}
        </button>
        {step < steps.length - 1 ? (
          <button onClick={() => setStep(s => s + 1)} disabled={step === 0 && !data.age}
            className="btn-primary flex items-center gap-2 disabled:opacity-50">
            {t('common.next')} <ChevronRight size={18} />
          </button>
        ) : (
          <button onClick={handleSubmit} disabled={loading} className="btn-primary flex items-center gap-2 disabled:opacity-60">
            {loading ? <><Loader2 size={18} className="animate-spin" /> Analyzing...</> : <><Activity size={18} /> {t('risk.analyze')}</>}
          </button>
        )}
      </div>
    </PageWrapper>
  );
}
