import { useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, CheckCircle2, AlertTriangle, ChevronLeft, ChevronRight,
  X, ZoomIn, Maximize2, Send, Loader2, MapPin, Phone, Calendar,
  Stethoscope, Building2, Navigation, Search, Info, Shield,
  ChevronRight as ChevronRightIcon, ExternalLink,
} from 'lucide-react';
import { symptomsData, severityConfig, screeningFlowData } from '../data/symptomsData';
import { Badge } from '../components/ui';
import { voiceAPI } from '../lib/api';

// ── Image Gallery ───────────────────────────────────────────────────────────
function ImageGallery({ images }: { images: { url: string; caption: string }[] }) {
  const [current, setCurrent] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const prev = () => setCurrent(p => (p - 1 + images.length) % images.length);
  const next = () => setCurrent(p => (p + 1) % images.length);

  return (
    <>
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="relative">
          <div className="relative h-64 sm:h-80 bg-slate-100 dark:bg-slate-700 overflow-hidden cursor-pointer" onClick={() => setFullscreen(true)}>
            <AnimatePresence mode="wait">
              <motion.img
                key={current}
                src={images[current]?.url}
                alt={images[current]?.caption}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="w-full h-full object-cover"
                onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=600&q=60'; }}
              />
            </AnimatePresence>
            {/* Overlay controls */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            <div className="absolute top-3 right-3 flex gap-2">
              <button onClick={e => { e.stopPropagation(); setZoomed(p => !p); setFullscreen(true); }}
                className="p-2 bg-black/40 hover:bg-black/60 rounded-xl text-white backdrop-blur-sm transition">
                <ZoomIn size={15} />
              </button>
              <button onClick={e => { e.stopPropagation(); setFullscreen(true); }}
                className="p-2 bg-black/40 hover:bg-black/60 rounded-xl text-white backdrop-blur-sm transition">
                <Maximize2 size={15} />
              </button>
            </div>
            <p className="absolute bottom-3 left-3 right-3 text-white text-xs font-medium drop-shadow-md">
              {images[current]?.caption}
            </p>
          </div>

          {images.length > 1 && (
            <>
              <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 rounded-xl text-white backdrop-blur-sm transition">
                <ChevronLeft size={16} />
              </button>
              <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 rounded-xl text-white backdrop-blur-sm transition">
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-2 p-3 overflow-x-auto scrollbar-hide">
            {images.map((img, i) => (
              <button key={i} onClick={() => setCurrent(i)}
                className={`flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${i === current ? 'border-teal-500 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                <img src={img.url} alt={img.caption} className="w-full h-full object-cover"
                  onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=100&q=60'; }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Modal */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
            onClick={() => { setFullscreen(false); setZoomed(false); }}
          >
            <button className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition">
              <X size={20} />
            </button>
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: zoomed ? 1.5 : 1 }}
              src={images[current]?.url}
              alt={images[current]?.caption}
              className="max-w-full max-h-full rounded-xl cursor-zoom-in object-contain"
              onClick={e => { e.stopPropagation(); setZoomed(p => !p); }}
            />
            <p className="absolute bottom-6 text-white/80 text-sm text-center px-4">{images[current]?.caption}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Screening Flow ──────────────────────────────────────────────────────────
function ScreeningFlow({ level }: { level: 'self' | 'clinical' | 'mammography' }) {
  const levels = ['self', 'clinical', 'mammography'] as const;
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
      <h3 className="font-bold text-slate-800 dark:text-white mb-5 flex items-center gap-2">
        <Shield size={18} className="text-teal-600" /> Recommended Screening Path
      </h3>
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        {levels.map((l, i) => {
          const data = screeningFlowData[l];
          const isActive = l === level;
          const isPast = data.level < screeningFlowData[level].level;
          return (
            <div key={l} className="flex sm:flex-col items-center sm:items-center gap-2 sm:gap-0 flex-1">
              <div className="flex sm:flex-col items-center gap-2 sm:gap-1 w-full">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 font-black text-sm transition-all ${
                  isActive ? `${data.color} text-white shadow-lg scale-110` :
                  isPast ? 'bg-slate-200 dark:bg-slate-600 text-slate-400' :
                  'bg-slate-100 dark:bg-slate-700 text-slate-400'
                }`}>
                  {isPast ? <CheckCircle2 size={18} /> : data.level}
                </div>
                <div className={`flex-1 sm:w-full text-center sm:mt-2 ${isActive ? data.textColor : 'text-slate-400 dark:text-slate-500'}`}>
                  <p className={`text-xs font-bold leading-tight ${isActive ? '' : ''}`}>{data.label}</p>
                  {isActive && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 hidden sm:block">
                      {data.steps.map((step, si) => (
                        <p key={si} className={`text-xs ${data.textColor} mt-1 flex items-start gap-1`}>
                          <ChevronRightIcon size={10} className="mt-0.5 flex-shrink-0" />{step}
                        </p>
                      ))}
                    </motion.div>
                  )}
                </div>
              </div>
              {i < levels.length - 1 && (
                <div className={`hidden sm:block h-0.5 w-full my-3 rounded-full ${data.level < screeningFlowData[level].level ? data.color : 'bg-slate-200 dark:bg-slate-600'}`} />
              )}
            </div>
          );
        })}
      </div>
      {/* Active step details on mobile */}
      <div className={`sm:hidden mt-4 p-3 rounded-xl ${screeningFlowData[level].bgColor} border ${screeningFlowData[level].borderColor}`}>
        <p className={`text-xs font-bold ${screeningFlowData[level].textColor} mb-2`}>{screeningFlowData[level].label}</p>
        {screeningFlowData[level].steps.map((step, i) => (
          <p key={i} className={`text-xs ${screeningFlowData[level].textColor} flex items-start gap-1 mt-1`}>
            <CheckCircle2 size={10} className="mt-0.5 flex-shrink-0" />{step}
          </p>
        ))}
      </div>
    </div>
  );
}

// ── Specialist Card ─────────────────────────────────────────────────────────
function SpecialistCard({ specialist, index }: { specialist: typeof symptomsData[0]['specialists'][0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="flex gap-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-600 hover:shadow-md transition-all"
    >
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-500 flex items-center justify-center flex-shrink-0 shadow">
        <Stethoscope size={18} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-slate-800 dark:text-white text-sm">{specialist.type}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{specialist.reason}</p>
        <p className="text-xs text-teal-600 dark:text-teal-400 mt-1 font-medium">{specialist.expertise}</p>
      </div>
    </motion.div>
  );
}

// ── AI Explanation Card ─────────────────────────────────────────────────────
function AIExplanationCard({ symptomName }: { symptomName: string }) {
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [asked, setAsked] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = [
    `What are the early signs of ${symptomName.toLowerCase()}?`,
    `When should I see a doctor about ${symptomName.toLowerCase()}?`,
    `What screening is recommended for ${symptomName.toLowerCase()}?`,
  ];

  const askAI = async (q?: string) => {
    const query = q || question;
    if (!query.trim()) return;
    setLoading(true);
    setAsked(true);
    setResponse('');
    try {
      const { data } = await voiceAPI.chat(
        `Regarding breast health symptom "${symptomName}": ${query}. Please provide educational information only. Always remind the user this is not a medical diagnosis.`,
        'en'
      );
      setResponse(data.response || data.message || 'I can provide general educational information about this symptom. Please consult a qualified healthcare professional for personal medical advice.');
    } catch {
      setResponse(`Thank you for your question about ${symptomName}. This symptom can indicate various conditions ranging from benign to serious. The most important step is to schedule an appointment with a healthcare professional who can physically examine you and recommend appropriate tests such as a clinical breast examination, mammography, or ultrasound. Early evaluation always leads to better outcomes. Remember: this is educational information, not a medical diagnosis.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-50 to-teal-50/40 dark:from-slate-800 dark:to-teal-900/10 rounded-2xl border border-teal-200 dark:border-teal-800 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-teal-100 dark:border-teal-800 bg-teal-700">
        <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
          <span className="text-white text-sm font-black">AI</span>
        </div>
        <div>
          <p className="font-bold text-white text-sm">Ask AI About This Symptom</p>
          <p className="text-teal-100 text-xs">Educational information powered by AI</p>
        </div>
      </div>

      <div className="p-5">
        {/* Disclaimer */}
        <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl mb-4">
          <AlertTriangle size={14} className="text-yellow-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-yellow-700 dark:text-yellow-400">
            This information is <strong>educational only</strong> and not a medical diagnosis. Always consult a qualified healthcare professional.
          </p>
        </div>

        {/* Suggestions */}
        {!asked && (
          <div className="mb-4 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Suggested Questions</p>
            {suggestions.map((s, i) => (
              <button key={i} onClick={() => { setQuestion(s); askAI(s); }}
                className="w-full text-left text-xs text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 px-3 py-2 rounded-lg border border-teal-200 dark:border-teal-800 transition-colors">
                💬 {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex gap-2 mb-4">
          <input
            ref={inputRef}
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && askAI()}
            placeholder={`Ask about ${symptomName.toLowerCase()}...`}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm transition-all"
          />
          <button
            onClick={() => askAI()}
            disabled={loading || !question.trim()}
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-xl transition-colors flex items-center gap-1.5 text-sm font-semibold flex-shrink-0"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          </button>
        </div>

        {/* AI Response */}
        <AnimatePresence>
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600">
              <Loader2 size={16} className="animate-spin text-teal-600" />
              <span className="text-sm text-slate-500 dark:text-slate-400">AI is generating a response...</span>
            </motion.div>
          )}
          {!loading && response && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-white dark:bg-slate-700 rounded-xl border border-teal-200 dark:border-teal-700 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 bg-teal-700 rounded-md flex items-center justify-center">
                  <span className="text-white text-[9px] font-black">AI</span>
                </div>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">AI Response</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{response}</p>
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
                ⚠️ This information is educational and not a medical diagnosis. Please consult a healthcare professional.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Find Doctors Section ────────────────────────────────────────────────────
function FindDoctors({ symptomId }: { symptomId: string }) {
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Mock doctors — replace with actual API call
  const mockDoctors = [
    { id: '1', name: 'Dr. Priya Sharma', speciality: 'Breast Surgeon', hospital: 'Apollo Hospital', distance: '2.3 km', phone: '+91-98765-43210' },
    { id: '2', name: 'Dr. Kavitha Reddy', speciality: 'Oncologist', hospital: 'AIIMS', distance: '4.1 km', phone: '+91-87654-32109' },
    { id: '3', name: 'Dr. Meera Nair', speciality: 'Gynecologist', hospital: 'Fortis Hospital', distance: '5.8 km', phone: '+91-76543-21098' },
  ];

  const handleSearch = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    setSearched(true);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-br from-teal-700 to-emerald-500 rounded-xl flex items-center justify-center">
          <Navigation size={16} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-slate-800 dark:text-white text-sm">Find Nearby Specialists</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Locate doctors for this symptom</p>
        </div>
      </div>

      <div className="p-5">
        {/* Search Controls */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input value={city} onChange={e => setCity(e.target.value)} placeholder="City (e.g. Mumbai)"
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all" />
          </div>
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input value={pincode} onChange={e => setPincode(e.target.value)} placeholder="Pincode"
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all" />
          </div>
          <button onClick={handleSearch} disabled={loading}
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-60 flex items-center gap-1.5 flex-shrink-0">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
            Search
          </button>
        </div>

        {/* Doctor Cards */}
        <AnimatePresence>
          {searched && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              {mockDoctors.map((doc, i) => (
                <motion.div key={doc.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                  className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600 hover:border-teal-300 dark:hover:border-teal-600 transition-all">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-gradient-to-br from-navy-800 to-teal-700 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Stethoscope size={15} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-white text-sm truncate">{doc.name}</p>
                      <p className="text-xs text-teal-600 dark:text-teal-400">{doc.speciality}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{doc.hospital} · {doc.distance}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0 ml-2">
                    <a href={`tel:${doc.phone}`}
                      className="p-2 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-400 rounded-lg transition-colors" title="Call Doctor">
                      <Phone size={13} />
                    </a>
                    <Link to="/appointments"
                      className="p-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg transition-colors" title="Book Appointment">
                      <Calendar size={13} />
                    </Link>
                  </div>
                </motion.div>
              ))}
              <Link to="/hospitals"
                className="flex items-center justify-center gap-2 w-full py-2.5 text-xs text-teal-600 dark:text-teal-400 font-semibold hover:text-teal-800 transition-colors">
                View all hospitals <ExternalLink size={11} />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        {!searched && (
          <p className="text-center text-xs text-slate-400 dark:text-slate-500 py-4">
            Enter your city or pincode to find specialists near you.
          </p>
        )}
      </div>
    </div>
  );
}

// ── Nearby Hospitals Section ────────────────────────────────────────────────
function NearbyHospitals() {
  const hospitals = [
    { name: 'Apollo Cancer Centre', address: 'Greams Road, Chennai', distance: '3.2 km', phone: '+91-44-2829-3333', services: ['Mammography', 'Ultrasound', 'Oncology'] },
    { name: 'Tata Memorial Hospital', address: 'Dr E Borges Road, Mumbai', distance: '6.7 km', phone: '+91-22-2417-7000', services: ['Mammography', 'MRI', 'Biopsy'] },
    { name: 'Fortis Memorial Research', address: 'Sector 44, Gurugram', distance: '8.1 km', phone: '+91-124-4962200', services: ['Screening', 'Oncology', 'Ultrasound'] },
  ];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-br from-navy-800 to-teal-600 rounded-xl flex items-center justify-center">
          <Building2 size={16} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-slate-800 dark:text-white text-sm">Nearby Screening Centers</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Certified breast screening hospitals</p>
        </div>
      </div>
      <div className="p-5 space-y-3">
        {hospitals.map((h, i) => (
          <motion.div key={h.name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
            className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600 hover:border-teal-300 dark:hover:border-teal-600 transition-all">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 dark:text-white text-sm">{h.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                  <MapPin size={10} />{h.address} · {h.distance}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {h.services.map(s => (
                <span key={s} className="flex items-center gap-1 text-[10px] font-medium text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800">
                  <CheckCircle2 size={9} />{s}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <a href={`tel:${h.phone}`}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 rounded-lg border border-teal-200 dark:border-teal-800 transition-colors">
                <Phone size={11} /> Call
              </a>
              <Link to="/appointments"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors">
                <Calendar size={11} /> Book Screening
              </Link>
            </div>
          </motion.div>
        ))}
        <Link to="/hospitals"
          className="flex items-center justify-center gap-2 w-full py-2.5 text-xs text-teal-600 dark:text-teal-400 font-semibold hover:text-teal-800 transition-colors">
          Explore all hospitals <ExternalLink size={11} />
        </Link>
      </div>
    </div>
  );
}

// ── Main Detail Page ────────────────────────────────────────────────────────
export default function SymptomDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const symptom = symptomsData.find(s => s.id === id);

  if (!symptom) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Info size={48} className="text-slate-300 dark:text-slate-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-2">Symptom Not Found</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">We couldn't find that symptom. Try going back to the full list.</p>
        <Link to="/symptoms" className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Symptoms
        </Link>
      </div>
    );
  }

  const cfg = severityConfig[symptom.severity];
  const currentIndex = symptomsData.findIndex(s => s.id === id);
  const prevSymptom = symptomsData[currentIndex - 1];
  const nextSymptom = symptomsData[currentIndex + 1];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-8"
    >
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6">
        <Link to="/symptoms" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors flex items-center gap-1">
          <ArrowLeft size={13} /> Symptoms
        </Link>
        <ChevronRightIcon size={12} />
        <span className="text-slate-700 dark:text-slate-300 font-medium truncate">{symptom.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Left / Main Column ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl p-6 border-2 ${cfg.cardBorder} ${cfg.bgSection} shadow-sm`}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cfg.gradient} flex items-center justify-center text-2xl shadow`}>
                  {symptom.emoji}
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white leading-tight">
                    {symptom.name}
                  </h1>
                  <Badge variant={cfg.badge} className="mt-1">{cfg.label}</Badge>
                </div>
              </div>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{symptom.description}</p>
          </motion.div>

          {/* Image Gallery */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <ImageGallery images={symptom.galleryImages} />
          </motion.div>

          {/* Why It Matters */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h2 className="font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
              <AlertTriangle size={17} className={cfg.text} /> Why It Matters
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{symptom.whyItMatters}</p>
          </motion.div>

          {/* What To Look For */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h2 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Search size={17} className="text-teal-600" /> What To Look For
            </h2>
            <ul className="space-y-2.5">
              {symptom.whatToLookFor.map((item, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.06 }}
                  className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 size={15} className="text-teal-500 flex-shrink-0 mt-0.5" />
                  {item}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Recommended Actions */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className={`rounded-2xl border-2 ${cfg.cardBorder} ${cfg.bgSection} p-6 shadow-sm`}>
            <h2 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Shield size={17} className={cfg.text} /> Recommended Actions
            </h2>
            <ul className="space-y-2.5">
              {symptom.recommendedActions.map((action, i) => (
                <li key={i} className={`flex items-start gap-3 text-sm ${cfg.text} font-medium`}>
                  <span className="flex-shrink-0 mt-0.5">→</span>{action}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Screening Methods */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h2 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Stethoscope size={17} className="text-teal-600" /> Recommended Screening Methods
            </h2>
            <div className="flex flex-wrap gap-2">
              {symptom.screeningMethods.map((method, i) => (
                <motion.span key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 + i * 0.05 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 rounded-xl border border-teal-200 dark:border-teal-800 text-xs font-semibold">
                  <CheckCircle2 size={11} />{method}
                </motion.span>
              ))}
            </div>
          </motion.div>

          {/* Screening Flow */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <ScreeningFlow level={symptom.screeningLevel} />
          </motion.div>

          {/* AI Card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <AIExplanationCard symptomName={symptom.name} />
          </motion.div>
        </div>

        {/* ── Right Sidebar ── */}
        <div className="space-y-6">
          {/* Specialists */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <p className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                <Stethoscope size={16} className="text-teal-600" /> Recommended Specialists
              </p>
            </div>
            <div className="p-4 space-y-3">
              {symptom.specialists.map((s, i) => <SpecialistCard key={i} specialist={s} index={i} />)}
            </div>
          </motion.div>

          {/* Find Doctors */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
            <FindDoctors symptomId={symptom.id} />
          </motion.div>

          {/* Nearby Hospitals */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
            <NearbyHospitals />
          </motion.div>

          {/* Quick Actions */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 }}
            className="bg-gradient-to-br from-teal-700 to-emerald-600 rounded-2xl p-5 text-white shadow-lg">
            <p className="font-bold mb-1">Take Action Now</p>
            <p className="text-teal-100 text-xs mb-4">Don't wait. Early detection saves lives.</p>
            <div className="space-y-2">
              <Link to="/risk" className="flex items-center justify-between w-full px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition-colors">
                <span>Check My Risk Level</span><ChevronRightIcon size={14} />
              </Link>
              <Link to="/appointments" className="flex items-center justify-between w-full px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition-colors">
                <span>Book Appointment</span><ChevronRightIcon size={14} />
              </Link>
              <Link to="/hospitals" className="flex items-center justify-between w-full px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-semibold transition-colors">
                <span>Find Hospitals</span><ChevronRightIcon size={14} />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex justify-between gap-4 mt-10 pt-6 border-t border-slate-200 dark:border-slate-700">
        {prevSymptom ? (
          <Link to={`/symptoms/${prevSymptom.id}`}
            className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-teal-400 dark:hover:border-teal-600 transition-all group text-sm font-semibold text-slate-600 dark:text-slate-300">
            <ChevronLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            <div className="text-left">
              <p className="text-[10px] text-slate-400 uppercase tracking-wide">Previous</p>
              <p className="text-slate-700 dark:text-slate-200">{prevSymptom.name}</p>
            </div>
          </Link>
        ) : <div />}
        {nextSymptom ? (
          <Link to={`/symptoms/${nextSymptom.id}`}
            className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-teal-400 dark:hover:border-teal-600 transition-all group text-sm font-semibold text-slate-600 dark:text-slate-300 text-right">
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wide">Next</p>
              <p className="text-slate-700 dark:text-slate-200">{nextSymptom.name}</p>
            </div>
            <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        ) : <div />}
      </div>
    </motion.div>
  );
}
