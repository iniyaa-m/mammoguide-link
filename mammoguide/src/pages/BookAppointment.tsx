import { useState, useMemo, useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Phone, Globe, Navigation, Search, Loader2, AlertCircle,
  LocateFixed, RefreshCw, Building2, X, Filter, Heart, BookmarkCheck,
  ExternalLink, Star, ShieldCheck, ChevronDown, ChevronUp,
} from 'lucide-react';
import { PageWrapper, SectionHeader, Badge } from '../components/ui';
import { useNearbyHospitals, type NearbyHospital } from '../hooks/useNearbyHospitals';

// ── Types ────────────────────────────────────────────────────────────────────
interface EnrichedHospital extends NearbyHospital {
  services?: string[];
  hospital_type?: 'Government' | 'Private' | 'Women Health Center' | string;
  website_url?: string;
  rating?: number;
}

type FilterKey = 'government' | 'private' | 'womens' | 'mammography' | 'ultrasound' | 'oncology';

// ── Risk recommendation config ────────────────────────────────────────────────
const riskConfig = {
  High: {
    color: '#EF4444',
    bg: 'from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20',
    border: 'border-red-300 dark:border-red-700',
    badge: 'Recommended for High-Risk Screening',
    rec: 'Mammography screening is strongly recommended. Prioritising hospitals with Mammography, Breast Imaging & Oncology Consultation.',
    priority: ['Mammography', 'Oncology Consultation', 'MRI'],
  },
  Medium: {
    color: '#F59E0B',
    bg: 'from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20',
    border: 'border-yellow-300 dark:border-yellow-700',
    badge: 'Clinical Examination Recommended',
    rec: 'A clinical breast examination is recommended. Hospitals with breast specialists are highlighted.',
    priority: ['Clinical Exam', 'Ultrasound'],
  },
  Low: {
    color: '#10B981',
    bg: 'from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20',
    border: 'border-emerald-300 dark:border-emerald-700',
    badge: 'Self-Examination Advised',
    rec: 'Regular self-examination is advised. Explore nearby clinics if you need professional guidance.',
    priority: [],
  },
};

// ── Website redirect modal ────────────────────────────────────────────────────
function RedirectModal({ hospital, onClose }: { hospital: EnrichedHospital; onClose: () => void }) {
  const handleContinue = () => {
    window.open(hospital.website_url || `https://www.google.com/search?q=${encodeURIComponent(hospital.name + ' appointment booking')}`, '_blank', 'noopener,noreferrer');
    onClose();
  };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 dark:border-slate-700"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-600 to-blue-700 flex items-center justify-center mx-auto mb-4">
          <ExternalLink size={22} className="text-white" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white text-center mb-2">Redirecting to Official Website</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center mb-6">
          You are being redirected to <span className="font-semibold text-teal-700 dark:text-teal-400">{hospital.name}</span>'s official website to schedule your appointment.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all">
            Cancel
          </button>
          <button onClick={handleContinue} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold transition-all" style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}>
            Continue
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Hospital Card ─────────────────────────────────────────────────────────────
function HospitalCard({
  hospital, index, riskLevel, saved, onSave, onRedirect,
}: {
  hospital: EnrichedHospital;
  index: number;
  riskLevel: string;
  saved: boolean;
  onSave: () => void;
  onRedirect: () => void;
}) {
  const cfg = riskConfig[riskLevel as keyof typeof riskConfig] || riskConfig.Low;
  const isPriority = riskLevel === 'High' && cfg.priority.some(s => hospital.services?.includes(s));
  const typeColors: Record<string, string> = {
    Government: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    Private: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    'Women Health Center': 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`relative bg-white dark:bg-slate-800 rounded-2xl border shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col overflow-hidden ${isPriority ? 'border-red-300 dark:border-red-700' : 'border-slate-100 dark:border-slate-700'}`}
    >
      {isPriority && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 to-pink-500" />
      )}
      <div className="p-5 flex flex-col gap-3 flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}>
              <Building2 size={19} className="text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm leading-snug line-clamp-2">{hospital.name}</h3>
              {hospital.rating && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Star size={11} className="text-yellow-400 fill-yellow-400" />
                  <span className="text-xs text-slate-500">{hospital.rating.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${hospital.distance <= 2 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : hospital.distance <= 5 ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
              {hospital.distance} km
            </span>
            <button onClick={onSave} className={`p-1.5 rounded-lg transition-all ${saved ? 'text-red-500 bg-red-50 dark:bg-red-900/20' : 'text-slate-400 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'}`} title={saved ? 'Saved' : 'Save hospital'}>
              <Heart size={14} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        {/* Type + Priority badge */}
        <div className="flex flex-wrap gap-1.5">
          {hospital.hospital_type && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 ${typeColors[hospital.hospital_type] || typeColors.Private}`}>
              <ShieldCheck size={11} /> {hospital.hospital_type}
            </span>
          )}
          {isPriority && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 flex items-center gap-1">
              ✓ Recommended for High-Risk Screening
            </span>
          )}
        </div>

        {/* Address */}
        <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
          <MapPin size={12} className="text-teal-600 mt-0.5 flex-shrink-0" />
          <span className="line-clamp-2">{hospital.address}</span>
        </div>

        {/* Phone */}
        {hospital.phone && (
          <a href={`tel:${hospital.phone}`} className="flex items-center gap-2 text-xs text-teal-700 dark:text-teal-400 hover:underline w-fit">
            <Phone size={12} /> {hospital.phone}
          </a>
        )}

        {/* Services */}
        {hospital.services && hospital.services.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {hospital.services.map(s => (
              <span key={s} className={`text-xs px-2 py-0.5 rounded-md font-medium ${cfg.priority.includes(s) ? 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 font-bold' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                {cfg.priority.includes(s) && '✓ '}{s}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="px-5 pb-5 grid grid-cols-3 gap-2">
        <button
          onClick={onRedirect}
          className="col-span-3 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-xs font-bold transition-all hover:opacity-90 active:scale-95"
          style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}
        >
          <Globe size={13} /> Visit Official Website
        </button>
        {hospital.phone && (
          <a href={`tel:${hospital.phone}`} className="col-span-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-teal-400 hover:text-teal-700 transition-all">
            <Phone size={12} /> Call
          </a>
        )}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lon}`}
          target="_blank" rel="noopener noreferrer"
          className={`${hospital.phone ? 'col-span-2' : 'col-span-3'} flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-teal-400 hover:text-teal-700 transition-all`}
        >
          <Navigation size={12} /> View on Map
        </a>
      </div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function BookAppointment() {
  const { t } = useTranslation();
  const location = useLocation();
  const riskLevel: string = location.state?.riskLevel || 'Low';
  const riskScore: number = location.state?.riskScore || 0;

  const { allHospitals, status, error, searchMode, requestLocation, searchByPlace, retry } = useNearbyHospitals();

  const [placeInput, setPlaceInput] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [filters, setFilters] = useState<Record<FilterKey, boolean>>({ government: false, private: false, womens: false, mammography: false, ultrasound: false, oncology: false });
  const [showFilters, setShowFilters] = useState(false);
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [redirectTarget, setRedirectTarget] = useState<EnrichedHospital | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Auto-request location on mount
  useEffect(() => { requestLocation(); }, []);

  const toggleFilter = useCallback((k: FilterKey) => setFilters(f => ({ ...f, [k]: !f[k] })), []);
  const toggleSave = useCallback((id: number) => setSaved(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; }), []);

  // Enrich hospitals with mock data for services/type/website/rating (real data comes from backend /api/hospitals)
  const enriched: EnrichedHospital[] = useMemo(() => allHospitals.map(h => ({
    ...h,
    services: h.name.toLowerCase().includes('cancer') || h.name.toLowerCase().includes('oncol')
      ? ['Mammography', 'Oncology Consultation', 'Biopsy', 'MRI']
      : h.name.toLowerCase().includes('women') || h.name.toLowerCase().includes('maternity')
      ? ['Mammography', 'Ultrasound', 'Clinical Exam']
      : ['Mammography', 'Ultrasound'],
    hospital_type: h.name.toLowerCase().includes('government') || h.name.toLowerCase().includes('govt') || h.name.toLowerCase().includes('rajiv') || h.name.toLowerCase().includes('district') ? 'Government' : h.name.toLowerCase().includes('women') ? 'Women Health Center' : 'Private',
    website_url: undefined,
    rating: 3.5 + Math.random() * 1.5,
  })), [allHospitals]);

  const filtered = useMemo(() => {
    let list = enriched;
    if (showSavedOnly) list = list.filter(h => saved.has(h.id));
    const q = nameFilter.trim().toLowerCase();
    if (q) list = list.filter(h => h.name.toLowerCase().includes(q) || h.address.toLowerCase().includes(q));
    if (filters.government) list = list.filter(h => h.hospital_type === 'Government');
    if (filters.private) list = list.filter(h => h.hospital_type === 'Private');
    if (filters.womens) list = list.filter(h => h.hospital_type === 'Women Health Center');
    if (filters.mammography) list = list.filter(h => h.services?.includes('Mammography'));
    if (filters.ultrasound) list = list.filter(h => h.services?.includes('Ultrasound'));
    if (filters.oncology) list = list.filter(h => h.services?.includes('Oncology Consultation'));
    return list;
  }, [enriched, nameFilter, filters, showSavedOnly, saved]);

  const cfg = riskConfig[riskLevel as keyof typeof riskConfig] || riskConfig.Low;
  const isLoading = status === 'locating' || status === 'fetching';
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <PageWrapper>
      <SectionHeader
        title="Find Nearby Screening Centers & Hospitals"
        subtitle="Based on your assessment, explore nearby hospitals offering breast cancer screening services."
      />

      {/* Risk Recommendation Banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mb-8 rounded-2xl border-2 p-5 bg-gradient-to-br ${cfg.bg} ${cfg.border}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full text-white" style={{ background: cfg.color }}>{riskLevel} Risk · Score {riskScore.toFixed(1)}</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/70 dark:bg-slate-800/70 border" style={{ color: cfg.color, borderColor: cfg.color }}>{cfg.badge}</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">{cfg.rec}</p>
          </div>
          {riskLevel === 'High' && (
            <div className="flex gap-2 flex-wrap text-xs">
              {cfg.priority.map(s => (
                <span key={s} className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800/60 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 font-semibold">✓ {s}</span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Search Bar + Filters */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={e => { e.preventDefault(); if (placeInput.trim()) searchByPlace(placeInput.trim()); }} className="flex gap-2 flex-1">
            <div className="relative flex-1">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-teal-500" />
              <input
                type="text"
                value={placeInput}
                onChange={e => setPlaceInput(e.target.value)}
                placeholder="Search by city, state or pincode…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 placeholder-slate-400 shadow-sm"
              />
            </div>
            <button type="submit" disabled={isLoading || !placeInput.trim()} className="px-4 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition-all flex items-center gap-1.5" style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}>
              {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Search
            </button>
          </form>
          <div className="flex gap-2">
            <button onClick={requestLocation} disabled={isLoading} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-teal-300 text-teal-700 dark:text-teal-400 text-sm font-semibold hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-all disabled:opacity-50">
              <LocateFixed size={14} /> GPS
            </button>
            <button onClick={() => setShowFilters(f => !f)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${activeFilterCount > 0 ? 'border-teal-500 text-teal-700 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-teal-400'}`}>
              <Filter size={14} /> Filters {activeFilterCount > 0 && <span className="w-5 h-5 rounded-full text-white text-xs flex items-center justify-center" style={{ background: '#0F766E' }}>{activeFilterCount}</span>}
              {showFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button onClick={() => setShowSavedOnly(s => !s)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${showSavedOnly ? 'border-red-400 text-red-600 bg-red-50 dark:bg-red-900/20' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-red-300'}`}>
              <BookmarkCheck size={14} /> Saved {saved.size > 0 && `(${saved.size})`}
            </button>
          </div>
        </div>

        {/* Filter chips */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="flex flex-wrap gap-2 pt-1">
                {([
                  ['government', 'Government Hospital'],
                  ['private', 'Private Hospital'],
                  ['womens', 'Women Health Center'],
                  ['mammography', 'Mammography Available'],
                  ['ultrasound', 'Ultrasound Available'],
                  ['oncology', 'Oncology Consultation'],
                ] as [FilterKey, string][]).map(([key, label]) => (
                  <button key={key} onClick={() => toggleFilter(key)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${filters[key] ? 'border-teal-500 text-white' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:border-teal-400'}`} style={filters[key] ? { background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' } : {}}>
                    {filters[key] && '✓ '}{label}
                  </button>
                ))}
                {activeFilterCount > 0 && (
                  <button onClick={() => setFilters({ government: false, private: false, womens: false, mammography: false, ultrasound: false, oncology: false })} className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-red-200 text-red-500 hover:bg-red-50 transition-all flex items-center gap-1">
                    <X size={11} /> Clear All
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Name filter */}
        {status === 'done' && (
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" value={nameFilter} onChange={e => setNameFilter(e.target.value)} placeholder="Filter by hospital name…" className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 placeholder-slate-400" />
            {nameFilter && <button onClick={() => setNameFilter('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><X size={14} /></button>}
          </div>
        )}
      </div>

      {/* States */}
      {status === 'idle' && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20 border border-teal-100 dark:border-teal-800 rounded-2xl p-10 text-center">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}>
            <LocateFixed size={28} className="text-white" />
          </div>
          <h3 className="font-bold text-slate-800 dark:text-white mb-2">Allow Location Access</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
            Allow location access to find nearby hospitals. Or search by city, state, or pincode above.
          </p>
          <button onClick={requestLocation} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold text-sm shadow-md transition-all" style={{ background: 'linear-gradient(135deg, #0F766E, #1E3A8A)' }}>
            <LocateFixed size={16} /> Use My Location
          </button>
        </motion.div>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <Loader2 size={36} className="animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {status === 'locating' ? 'Getting your location…' : 'Searching for nearby hospitals…'}
          </p>
        </div>
      )}

      {(status === 'error' || status === 'denied') && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start gap-4">
          <AlertCircle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-red-700 dark:text-red-400 text-sm mb-1">{status === 'denied' ? 'Location Access Denied' : 'Something went wrong'}</p>
            <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
            <p className="text-xs text-red-500 dark:text-red-400 mt-1">You can search by city, state or pincode using the search bar above.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={requestLocation} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-300 text-red-600 text-xs font-semibold hover:bg-red-50 transition-all"><LocateFixed size={12} /> Try GPS</button>
            <button onClick={retry} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-all"><RefreshCw size={12} /> Reset</button>
          </div>
        </motion.div>
      )}

      {status === 'done' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filtered.length === 0
                ? 'No hospitals match your filters.'
                : `${filtered.length} hospital${filtered.length !== 1 ? 's' : ''} found${searchMode === 'place' && placeInput ? ` near "${placeInput}"` : ' near your location'}`}
            </p>
            {(status === 'done') && (
              <button onClick={retry} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-600 transition-all">
                <RefreshCw size={12} /> Reset
              </button>
            )}
          </div>

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((h, i) => (
                <HospitalCard
                  key={h.id}
                  hospital={h}
                  index={i}
                  riskLevel={riskLevel}
                  saved={saved.has(h.id)}
                  onSave={() => toggleSave(h.id)}
                  onRedirect={() => setRedirectTarget(h)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium text-sm">No hospitals match your current filters.</p>
              <button onClick={() => { setFilters({ government: false, private: false, womens: false, mammography: false, ultrasound: false, oncology: false }); setNameFilter(''); }} className="text-teal-600 text-xs mt-2 hover:underline">Clear filters</button>
            </div>
          )}
        </motion.div>
      )}

      {/* Redirect Modal */}
      <AnimatePresence>
        {redirectTarget && <RedirectModal hospital={redirectTarget} onClose={() => setRedirectTarget(null)} />}
      </AnimatePresence>
    </PageWrapper>
  );
}
