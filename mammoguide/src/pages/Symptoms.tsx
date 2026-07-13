import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Search, Filter, ArrowRight, Info,
  Eye, ChevronDown, Shield, Activity, BookOpen,
} from 'lucide-react';
import { symptomsData, severityConfig, type Severity } from '../data/symptomsData';
import { Badge } from '../components/ui';

// ── Emergency Banner ────────────────────────────────────────────────────────
function EmergencyBanner() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="bg-red-600 text-white px-4 py-3 flex items-center justify-between gap-3 text-sm"
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <AlertTriangle size={16} className="flex-shrink-0" />
        <span className="font-medium">Medical Disclaimer:</span>
        <span className="hidden sm:inline truncate">
          This information is educational only and not a substitute for professional medical diagnosis. If you notice any symptoms, please consult a qualified healthcare professional immediately.
        </span>
        <span className="sm:hidden">This is educational only. Consult a doctor for any symptoms.</span>
      </div>
      <button onClick={() => setVisible(false)} className="flex-shrink-0 text-red-200 hover:text-white text-lg leading-none">×</button>
    </motion.div>
  );
}

// ── Symptom Card ────────────────────────────────────────────────────────────
function SymptomCard({ symptom, index }: { symptom: typeof symptomsData[0]; index: number }) {
  const cfg = severityConfig[symptom.severity];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Link to={`/symptoms/${symptom.id}`} className="block h-full">
        <div className={`h-full bg-white dark:bg-slate-800 rounded-2xl border-2 ${cfg.cardBorder} shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group`}>
          {/* Top color bar */}
          <div className={`h-1.5 w-full bg-gradient-to-r ${cfg.gradient}`} />

          <div className="p-5">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-3 h-3 rounded-full ${cfg.dot} ring-4 ${cfg.ring} ring-opacity-20 flex-shrink-0 mt-0.5`} />
                <span className="text-xl">{symptom.emoji}</span>
              </div>
              <Badge variant={cfg.badge} className="text-xs">{cfg.label}</Badge>
            </div>

            {/* Thumbnail */}
            <div className="w-full h-32 rounded-xl overflow-hidden mb-4 bg-slate-100 dark:bg-slate-700">
              <img
                src={symptom.galleryImages[0]?.url}
                alt={symptom.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=400&q=60'; }}
              />
            </div>

            <h3 className="font-bold text-slate-800 dark:text-white text-base mb-2 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
              {symptom.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4 line-clamp-2">
              {symptom.shortDesc}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${cfg.text}`}>
                {symptom.screeningMethods.length} screening methods
              </span>
              <span className="flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400 font-semibold group-hover:gap-2 transition-all">
                Learn More <ArrowRight size={12} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// ── Symptom Section ─────────────────────────────────────────────────────────
function SymptomSection({ severity, items }: { severity: Severity; items: typeof symptomsData }) {
  const cfg = severityConfig[severity];
  const [expanded, setExpanded] = useState(true);
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="mb-12"
    >
      {/* Section Header */}
      <button
        onClick={() => setExpanded(p => !p)}
        className={`w-full flex items-center gap-3 p-5 rounded-2xl border-2 ${cfg.bgSection} ${cfg.border} mb-5 text-left hover:shadow-md transition-all duration-200`}
      >
        <span className="text-2xl">{cfg.icon}</span>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-black text-slate-800 dark:text-white">{cfg.sectionTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{cfg.description}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Badge variant={cfg.badge} className="text-sm px-3 py-1">{items.length} symptoms</Badge>
          <ChevronDown
            size={18}
            className={`text-slate-400 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {items.map((s, i) => <SymptomCard key={s.id} symptom={s} index={i} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

// ── Stats Bar ───────────────────────────────────────────────────────────────
function StatsBar() {
  const high = symptomsData.filter(s => s.severity === 'high').length;
  const medium = symptomsData.filter(s => s.severity === 'medium').length;
  const low = symptomsData.filter(s => s.severity === 'low').length;
  return (
    <div className="grid grid-cols-3 gap-4 mb-10">
      {[
        { label: 'High Priority', count: high, color: 'bg-red-500', bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400', border: 'border-red-200 dark:border-red-800' },
        { label: 'Medium Priority', count: medium, color: 'bg-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-400', border: 'border-yellow-200 dark:border-yellow-800' },
        { label: 'Low Priority', count: low, color: 'bg-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800' },
      ].map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.1 }}
          className={`${s.bg} border ${s.border} rounded-2xl p-4 text-center`}
        >
          <div className={`w-8 h-8 ${s.color} rounded-full mx-auto mb-2 flex items-center justify-center`}>
            <span className="text-white font-black text-sm">{s.count}</span>
          </div>
          <p className={`text-xs font-semibold ${s.text}`}>{s.label}</p>
        </motion.div>
      ))}
    </div>
  );
}

// ── Awareness Tips ──────────────────────────────────────────────────────────
function AwarenessTips() {
  const tips = [
    { icon: <Activity size={20} />, title: 'Monthly Self-Exam', desc: 'Examine your breasts every month, 3–5 days after your period ends.' },
    { icon: <Shield size={20} />, title: 'Annual Screening', desc: 'Women over 40 should get annual mammograms. Earlier if high risk.' },
    { icon: <BookOpen size={20} />, title: 'Know Your Baseline', desc: 'Understand what is normal for your body so you notice changes quickly.' },
    { icon: <Eye size={20} />, title: 'Visual Inspection', desc: 'Stand in front of a mirror with arms raised to look for shape changes.' },
  ];
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="mt-4 mb-12"
    >
      <div className="bg-gradient-to-br from-teal-700 to-navy-800 rounded-3xl p-8 text-white">
        <h2 className="text-2xl font-black mb-2">Awareness & Prevention Tips</h2>
        <p className="text-teal-100 text-sm mb-7">Early detection saves lives. Follow these guidelines consistently.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tips.map((tip, i) => (
            <motion.div
              key={tip.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white/10 backdrop-blur rounded-2xl p-5"
            >
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-3">
                {tip.icon}
              </div>
              <p className="font-bold text-sm mb-1">{tip.title}</p>
              <p className="text-teal-100 text-xs leading-relaxed">{tip.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function Symptoms() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Severity | 'all'>('all');

  const filtered = symptomsData.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.shortDesc.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || s.severity === filter;
    return matchSearch && matchFilter;
  });

  const grouped = (['high', 'medium', 'low'] as Severity[]).map(sev => ({
    severity: sev,
    items: filtered.filter(s => s.severity === sev),
  })).filter(g => g.items.length > 0);

  return (
    <div>
      <EmergencyBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-400 text-sm font-semibold mb-5">
            <Shield size={14} />
            Breast Health Awareness
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-800 dark:text-white mb-4 leading-tight">
            Symptoms &amp;{' '}
            <span className="bg-gradient-to-r from-teal-700 to-emerald-500 bg-clip-text text-transparent">
              Awareness
            </span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-2xl mx-auto">
            Know the signs. Detect early. Save lives.
          </p>
        </motion.div>

        {/* Stats */}
        <StatsBar />

        {/* Search + Filter Bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-col sm:flex-row gap-3 mb-10"
        >
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search symptoms..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-400 flex-shrink-0" />
            {(['all', 'high', 'medium', 'low'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold capitalize transition-all border ${
                  filter === f
                    ? 'bg-teal-700 text-white border-teal-700 shadow-md'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-teal-400'
                }`}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
        </motion.div>

        {/* No results */}
        {filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Info size={40} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400">No symptoms found matching your search.</p>
          </motion.div>
        )}

        {/* Symptom Sections */}
        {grouped.map(({ severity, items }) => (
          <SymptomSection key={severity} severity={severity} items={items} />
        ))}

        {/* Awareness Tips */}
        <AwarenessTips />

        {/* Bottom Disclaimer */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-start gap-3"
        >
          <Info size={20} className="text-teal-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">Important Medical Notice</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              The information provided on this page is for educational purposes only and does not constitute medical advice, diagnosis, or treatment. Always seek the guidance of a qualified healthcare professional with any questions you may have regarding a medical condition. Do not disregard or delay seeking professional medical advice because of something you have read here.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
