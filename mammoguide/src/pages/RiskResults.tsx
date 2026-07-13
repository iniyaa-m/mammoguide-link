import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { RadialBarChart, RadialBar, PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, CheckCircle, AlertCircle, ArrowRight, Info, Brain, CalendarPlus } from 'lucide-react';
import { Card, Badge, PageWrapper } from '../components/ui';

interface ApiResult {
  id: string;
  risk_score: number;
  risk_level: string;
  recommendation: string;
  factors: { factor: string; impact: number; description: string }[];
  next_steps: string[];
  created_at: string;
}

const levelConfig = {
  Low:    { color: '#10B981', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', badge: 'emerald' as const, icon: <CheckCircle className="text-emerald-600" /> },
  Medium: { color: '#F59E0B', bg: 'bg-yellow-50 dark:bg-yellow-900/20',   border: 'border-yellow-200 dark:border-yellow-800',   badge: 'yellow' as const,  icon: <AlertCircle className="text-yellow-600" /> },
  High:   { color: '#EF4444', bg: 'bg-red-50 dark:bg-red-900/20',         border: 'border-red-200 dark:border-red-800',           badge: 'red' as const,     icon: <AlertTriangle className="text-red-600" /> },
};

export default function RiskResults() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const result = (location.state?.result || null) as ApiResult | null;

  if (!result) {
    return (
      <PageWrapper className="max-w-lg text-center">
        <p className="text-slate-500 dark:text-slate-400 mb-4">No assessment data found.</p>
        <Link to="/risk" className="btn-primary">Take Assessment</Link>
      </PageWrapper>
    );
  }

  const cfg = levelConfig[result.risk_level as keyof typeof levelConfig] || levelConfig.Low;
  const score = result.risk_score;
  const radialData = [{ name: 'Score', value: score, fill: cfg.color }];
  const pieData = [
    { name: 'Low Risk',  value: 30, color: '#10B981' },
    { name: 'Med Risk',  value: 30, color: '#F59E0B' },
    { name: 'High Risk', value: 40, color: '#EF4444' },
  ];

  return (
    <PageWrapper>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
        <h1 className="section-title mb-3">{t('risk.score')}</h1>
        <p className="text-slate-500 dark:text-slate-400">Your personalized AI risk analysis results</p>
      </motion.div>

      {/* Score + AI Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
          <Card className="text-center">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">{t('risk.score')}</p>
            <div className="relative h-48">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#f1f5f9' }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black" style={{ color: cfg.color }}>{score.toFixed(1)}</span>
                <span className="text-xs text-slate-400 font-medium">/ 100</span>
              </div>
            </div>
            <div className={`mt-3 p-3 rounded-xl border ${cfg.bg} ${cfg.border}`}>
              <div className="flex items-center justify-center gap-2">
                {cfg.icon}
                <span className="font-bold text-lg" style={{ color: cfg.color }}>{result.risk_level} Risk</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="col-span-1 lg:col-span-2">
          <Card className="h-full">
            <div className="flex items-center gap-2 mb-5">
              <Brain size={18} className="text-teal-600" />
              <h3 className="font-bold text-slate-800 dark:text-white">{t('risk.ai_explanation')}</h3>
              <Badge variant="teal" className="ml-auto text-xs">Groq AI · LLaMA 3.3</Badge>
            </div>
            <div className="space-y-3">
              {result.factors.map((exp, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.1 }}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${exp.impact > 0 ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                        {exp.impact > 0 ? `+${exp.impact}` : '0'}
                      </span>
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{exp.factor}</span>
                    </div>
                    <span className="text-xs text-slate-400 max-w-[180px] truncate text-right">{exp.description}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((exp.impact / 35) * 100, 100)}%` }}
                      transition={{ duration: 1, delay: 0.4 + i * 0.1 }}
                      className="h-full rounded-full"
                      style={{ background: exp.impact > 0 ? '#EF4444' : '#10B981' }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Charts + Category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Risk Distribution</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {pieData.map(d => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-500">
                <div className="w-3 h-3 rounded-full" style={{ background: d.color }} />
                {d.name}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">{t('risk.category')}</h3>
          <div className={`p-5 rounded-2xl border ${cfg.bg} ${cfg.border} mb-4`}>
            <div className="flex items-center gap-3 mb-2">{cfg.icon}
              <div>
                <p className="font-bold text-lg" style={{ color: cfg.color }}>{result.risk_level} Risk</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Score: {score.toFixed(1)} / 100</p>
              </div>
            </div>
            <Badge variant={cfg.badge}>AI Assessed</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{result.recommendation}</p>
        </Card>
      </div>

      {/* Next Steps */}
      {result.next_steps?.length > 0 && (
        <Card className="mb-8">
          <div className="flex items-center gap-2 mb-5">
            <Info size={18} className="text-teal-600" />
            <h3 className="font-bold text-xl text-slate-800 dark:text-white">{t('risk.recommendations')}</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {result.next_steps.map((step, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.08 }}
                className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{step}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {/* Book Appointment CTA */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className={`mb-8 rounded-2xl border-2 p-6 text-center ${
          result.risk_level === 'High'
            ? 'border-red-300 bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 dark:border-red-700'
            : result.risk_level === 'Medium'
            ? 'border-yellow-300 bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 dark:border-yellow-700'
            : 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:border-emerald-700'
        }`}
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <CalendarPlus size={22} style={{ color: cfg.color }} />
          <h3 className="font-bold text-xl" style={{ color: cfg.color }}>
            {result.risk_level === 'High' ? 'Immediate Screening Recommended' : 'Schedule Your Screening'}
          </h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-5 max-w-lg mx-auto">
          {result.risk_level === 'High'
            ? 'Based on your High Risk score, we strongly recommend booking a mammography screening at a certified centre near you.'
            : result.risk_level === 'Medium'
            ? 'A clinical breast examination is recommended. Find a specialist near you.'
            : 'Regular self-examination is advised. Explore nearby clinics if needed.'}
        </p>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/book-appointment', { state: { riskLevel: result.risk_level, riskScore: result.risk_score } })}
          className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-white font-bold text-base shadow-lg focus:outline-none focus:ring-4 focus:ring-offset-2 transition-all"
          style={{ background: `linear-gradient(135deg, #0F766E, #1E3A8A)`, boxShadow: '0 8px 32px rgba(15,118,110,0.35)', focusRingColor: '#0F766E' }}
        >
          <CalendarPlus size={20} />
          Book Appointment
          <ArrowRight size={18} />
        </motion.button>
      </motion.div>

      <div className="flex flex-wrap gap-4 justify-center">
        <Link to="/risk" className="btn-outline">Retake Assessment</Link>
      </div>
    </PageWrapper>
  );
}
