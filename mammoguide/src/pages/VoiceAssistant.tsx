import { useState, useRef, useEffect, useCallback, Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Send, Trash2, Sparkles, User, ChevronRight,
  Brain, Activity, Shield, Bell, MapPin, BookOpen, Heart,
  TrendingUp, MessageSquare, Settings, X, CheckCircle2,
  Volume2, VolumeX, Info, Star, Zap, Loader2, AlertCircle,
} from 'lucide-react';
import { voiceAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth';
import { useNearbyHospitals } from '../hooks/useNearbyHospitals';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  topicTag?: string;
  agentUsed?: string;
  audioB64?: string;
  timestamp: Date;
}
interface Persona { first_name: string; awareness_score: number; topics_completed: string[]; is_returning: boolean; }
interface Progress { topics_completed: string[]; awareness_score: number; total_conversations: number; milestones: string[]; }
type VoiceMode = 'idle' | 'recording' | 'processing' | 'speaking';

// ── Error Boundary ────────────────────────────────────────────────────────────
// Catches any render crash so the page never goes blank
class VoiceErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null };
  static getDerivedStateFromError(e: Error) { return { error: e.message }; }
  componentDidCatch(e: Error, info: ErrorInfo) { console.error('[VoiceAssistant crash]', e, info); }
  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8">
          <AlertCircle size={48} className="text-red-400" />
          <p className="text-lg font-bold text-slate-700 dark:text-slate-200">Voice Assistant encountered an error</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-md">{this.state.error}</p>
          <button
            onClick={() => this.setState({ error: null })}
            className="px-6 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            Reload Assistant
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Constants ─────────────────────────────────────────────────────────────────
const AGENT_ICONS: Record<string, ReactNode> = {
  'Education Agent': <BookOpen size={12} />,
  'Self-Exam Coach': <Heart size={12} />,
  'Reminder Agent': <Bell size={12} />,
  'Resource Finder': <MapPin size={12} />,
  'Conversation Manager': <MessageSquare size={12} />,
};
const TOPIC_COLORS: Record<string, string> = {
  symptoms: 'text-red-500 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
  screening: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  self_examination: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
  risk_factors: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800',
  prevention: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
  resource_finder: 'text-teal-500 bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800',
  reminders: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
  greeting: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800',
  general: 'text-slate-500 bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600',
};
const QUICK_TOPICS = [
  { icon: <Activity size={15} />, label: 'Symptoms', query: 'What are the warning signs of breast cancer?' },
  { icon: <Heart size={15} />, label: 'Self-Exam', query: 'Guide me through a breast self-examination' },
  { icon: <Shield size={15} />, label: 'Screening', query: 'When should I get a mammogram?' },
  { icon: <Brain size={15} />, label: 'Risk Factors', query: 'What are the main risk factors for breast cancer?' },
  { icon: <BookOpen size={15} />, label: 'Prevention', query: 'How can I reduce my risk of breast cancer?' },
  { icon: <MapPin size={15} />, label: 'Find Doctors', query: 'Help me find a breast specialist near me' },
];

// ── Sub-components ────────────────────────────────────────────────────────────
function VoiceOrb({ mode, onClick }: { mode: VoiceMode; onClick: () => void }) {
  const isRecording = mode === 'recording';
  const isProcessing = mode === 'processing';
  const isSpeaking = mode === 'speaking';
  return (
    <div className="flex flex-col items-center gap-3">
      <motion.button
        onClick={onClick}
        whileTap={{ scale: 0.94 }}
        animate={isRecording
          ? { boxShadow: ['0 0 0 0 rgba(239,68,68,0.5)', '0 0 0 20px rgba(239,68,68,0)', '0 0 0 0 rgba(239,68,68,0)'] }
          : isSpeaking
          ? { boxShadow: ['0 0 0 0 rgba(15,118,110,0.5)', '0 0 0 20px rgba(15,118,110,0)', '0 0 0 0 rgba(15,118,110,0)'] }
          : {}}
        transition={{ repeat: Infinity, duration: 1.4 }}
        className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 ${
          isRecording ? 'bg-red-500 hover:bg-red-600'
          : isProcessing ? 'bg-slate-400 cursor-not-allowed'
          : isSpeaking ? 'bg-emerald-500 hover:bg-emerald-600'
          : 'bg-gradient-to-br from-teal-700 to-emerald-500 hover:from-teal-800 hover:to-emerald-600'
        }`}
        disabled={isProcessing}
        title={isRecording ? 'Stop recording' : isSpeaking ? 'Tap to stop' : 'Start recording'}
      >
        {isProcessing ? <Loader2 size={22} className="text-white animate-spin" />
         : isRecording ? <MicOff size={22} className="text-white" />
         : isSpeaking ? <Volume2 size={22} className="text-white" />
         : <Mic size={22} className="text-white" />}
      </motion.button>
      <span className={`text-xs font-semibold ${
        isRecording ? 'text-red-500' : isSpeaking ? 'text-emerald-600 dark:text-emerald-400'
        : isProcessing ? 'text-slate-400' : 'text-slate-400 dark:text-slate-500'
      }`}>
        {isRecording ? '● REC' : isSpeaking ? '▶ Speaking' : isProcessing ? 'Processing...' : 'Voice'}
      </span>
      <AnimatePresence>
        {(isRecording || isSpeaking) && (
          <motion.div initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: 0 }}
            className="flex items-end gap-0.5 h-7">
            {Array.from({ length: 16 }).map((_, i) => (
              <motion.div key={i}
                animate={{ scaleY: [0.2, 1, 0.2] }}
                transition={{ repeat: Infinity, duration: 0.6 + (i % 4) * 0.1, delay: i * 0.04 }}
                className={`w-1 rounded-full origin-bottom ${isRecording ? 'bg-red-400' : 'bg-emerald-500'}`}
                style={{ height: 24 }} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 items-end">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-700 to-emerald-500 flex items-center justify-center flex-shrink-0 shadow">
        <Sparkles size={14} className="text-white" />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-sm">
        <div className="flex gap-1.5 items-center">
          {[0, 1, 2].map(i => (
            <motion.div key={i} animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.15 }}
              className="w-2 h-2 bg-teal-500 rounded-full" />
          ))}
          <span className="text-xs text-slate-400 ml-1">MammoGuard is thinking...</span>
        </div>
      </div>
    </div>
  );
}

function ProgressRing({ score }: { score: number }) {
  const r = 20; const circ = 2 * Math.PI * r;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center">
      <svg width="56" height="56" className="-rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        <motion.circle cx="28" cy="28" r={r} fill="none" stroke="url(#tg)" strokeWidth="4"
          strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (score / 100) * circ }}
          transition={{ duration: 1.2, ease: 'easeOut' }} />
        <defs>
          <linearGradient id="tg" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0F766E" /><stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-xs font-black text-teal-700 dark:text-teal-400">{score}</span>
    </div>
  );
}

function SettingsPanel({ onClose, onSave }: { onClose: () => void; onSave: (p: any) => void }) {
  const [style, setStyle] = useState('friendly');
  const [reminder, setReminder] = useState('none');
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
      className="absolute right-0 top-12 z-50 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="font-bold text-slate-800 dark:text-white text-sm">Assistant Settings</p>
        <button onClick={onClose} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400"><X size={15} /></button>
      </div>
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Communication Style</p>
          <div className="grid grid-cols-3 gap-1.5">
            {['friendly', 'simple', 'detailed'].map(s => (
              <button key={s} onClick={() => setStyle(s)}
                className={`py-1.5 rounded-lg text-xs font-semibold capitalize border transition-all ${style === s ? 'bg-teal-700 text-white border-teal-700' : 'border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-teal-400'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Reminder Preference</p>
          <div className="grid grid-cols-2 gap-1.5">
            {['none', 'email', 'sms', 'both'].map(r => (
              <button key={r} onClick={() => setReminder(r)}
                className={`py-1.5 rounded-lg text-xs font-semibold capitalize border transition-all ${reminder === r ? 'bg-teal-700 text-white border-teal-700' : 'border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-teal-400'}`}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => { onSave({ communication_style: style, reminder_preference: reminder }); onClose(); }}
          className="w-full py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors">
          Save Settings
        </button>
      </div>
    </motion.div>
  );
}

// ── Hospital query detector ───────────────────────────────────────────────────
function isHospitalQuery(text: string): boolean {
  const t = text.toLowerCase();
  return (
    (t.includes('hospital') || t.includes('clinic') || t.includes('screening center') ||
     t.includes('screening centre') || t.includes('specialist') || t.includes('doctor near')) &&
    (t.includes('near') || t.includes('nearby') || t.includes('find') || t.includes('locate') ||
     t.includes('closest') || t.includes('around me') || t.includes('near me'))
  );
}

// ── Safe error extractor — always returns a plain string, never an object ─────
function extractError(err: any): string {
  const d = err?.response?.data;
  // FastAPI validation error: { detail: [{type, loc, msg, input}, ...] }
  if (Array.isArray(d?.detail)) {
    return d.detail.map((e: any) => (typeof e?.msg === 'string' ? e.msg : JSON.stringify(e))).join('; ');
  }
  if (typeof d?.detail === 'string') return d.detail;
  if (typeof d?.message === 'string') return d.message;
  if (typeof err?.message === 'string') return err.message;
  return 'Unknown error';
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const genId = () => Math.random().toString(36).slice(2);

// ── Main Component ────────────────────────────────────────────────────────────
function VoiceAssistantInner() {
  const { i18n } = useTranslation();
  const { user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('idle');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [currentAgent, setCurrentAgent] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const { allHospitals: nearbyHospitals, status: hospitalStatus, requestLocation } = useNearbyHospitals();

  // Refs — all declared before any useCallback that references them
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const sessionHistoryRef = useRef<any[]>([]);
  const voiceModeRef = useRef<VoiceMode>('idle');
  const ttsEnabledRef = useRef(true);
  const langRef = useRef(i18n.language);

  // Keep refs in sync with state/props
  useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);
  useEffect(() => { langRef.current = i18n.language; }, [i18n.language]);

  // Sync both ref and state atomically — stable, never recreated
  const setVM = useCallback((m: VoiceMode) => {
    voiceModeRef.current = m;
    setVoiceMode(m);
  }, []);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isProcessing]);

  // ── Init ────────────────────────────────────────────────────────────────────
  const addMsg = useCallback((msg: Omit<Message, 'id' | 'timestamp'>) => {
    setMessages(prev => [...prev, { ...msg, id: genId(), timestamp: new Date() }]);
  }, []);

  const initializeAssistant = useCallback(async () => {
    if (user) {
      try {
        const [personaRes, progressRes] = await Promise.all([voiceAPI.getPersona(), voiceAPI.getProgress()]);
        setPersona(personaRes.data);
        setProgress(progressRes.data);
        const p = personaRes.data; const prog = progressRes.data;
        const name = p?.first_name ? `, ${p.first_name}` : '';
        const text = p?.is_returning
          ? `Welcome back${name}! 🌸${prog?.awareness_score > 0 ? ` Awareness score: ${prog.awareness_score}/100.` : ''}\n\nHow can I help you today?\n\nRemember: always consult a qualified healthcare professional.`
          : "👋 Hello! I'm MammoGuard, your breast health companion.\n\nHow can I help you today? Please consult a qualified healthcare professional for any medical concerns.";
        setMessages([{ id: genId(), role: 'ai', text, topicTag: 'greeting', agentUsed: 'Conversation Manager', timestamp: new Date() }]);
      } catch {
        setMessages([{ id: genId(), role: 'ai', text: "👋 Hello! I'm MammoGuard.\n\nSign in to unlock personalized responses.\n\nHow can I help you today?", topicTag: 'greeting', agentUsed: 'Conversation Manager', timestamp: new Date() }]);
      }
    } else {
      setMessages([{ id: genId(), role: 'ai', text: "👋 Hello! I'm MammoGuard.\n\nSign in to unlock personalized responses.\n\nHow can I help you today?", topicTag: 'greeting', agentUsed: 'Conversation Manager', timestamp: new Date() }]);
    }
    setSuggestions(['What are symptoms of breast cancer?', 'Guide me through a self-examination', 'When should I get screened?']);
  }, [user]);

  useEffect(() => { initializeAssistant(); }, [initializeAssistant]);

  // ── Audio helpers ───────────────────────────────────────────────────────────
  const stopAudio = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.onended = null;
      currentAudioRef.current.onerror = null;
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setVM('idle');
  }, [setVM]);

  const playAudioB64 = useCallback((b64: string) => {
    try {
      stopAudio();
      const bytes = atob(b64);
      const arr = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([arr], { type: 'audio/mpeg' }));
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      setVM('speaking');
      audio.onended = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
      audio.onerror = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
      audio.play().catch(() => { currentAudioRef.current = null; setVM('idle'); });
    } catch {
      setVM('idle');
    }
  }, [stopAudio, setVM]);

  const replayTTS = useCallback(async (text: string) => {
    if (voiceModeRef.current !== 'idle') return;
    try {
      setVM('speaking');
      const { data } = await voiceAPI.speak(text);
      const url = URL.createObjectURL(data);
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      audio.onended = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
      audio.onerror = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
      audio.play().catch(() => { currentAudioRef.current = null; setVM('idle'); });
    } catch {
      setVM('idle');
    }
  }, [setVM]);

  // ── Hospital voice handler ──────────────────────────────────────────────────
  const handleHospitalQuery = useCallback(() => {
    if (hospitalStatus === 'done' && nearbyHospitals.length > 0) {
      const top3 = nearbyHospitals.slice(0, 3);
      const lines = top3.map((h, i) => {
        const rank = ['The closest', 'The second closest', 'The third closest'][i];
        const phone = h.phone ? ` Their contact number is ${h.phone}.` : '';
        return `${rank} is ${h.name}, ${h.distance} kilometres away.${phone}`;
      });
      const response =
        `I found ${top3.length} hospital${top3.length > 1 ? 's' : ''} near you. ` +
        lines.join(' ') +
        ' Would you like directions to any of these hospitals? You can visit the Hospitals page for the full list and Get Directions button.';
      addMsg({ role: 'ai', text: response, topicTag: 'resource_finder', agentUsed: 'Resource Finder' });
      if (ttsEnabledRef.current) {
        voiceAPI.speak(response).then(({ data }) => {
          const url = URL.createObjectURL(data);
          const audio = new Audio(url);
          currentAudioRef.current = audio;
          setVM('speaking');
          audio.onended = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
          audio.onerror = () => { URL.revokeObjectURL(url); currentAudioRef.current = null; setVM('idle'); };
          audio.play().catch(() => setVM('idle'));
        }).catch(() => {});
      }
      setSuggestions(['Get directions to the nearest hospital', 'What is the phone number?', 'Find breast screening centers']);
      return;
    }
    // Location not yet fetched — request it
    addMsg({
      role: 'ai',
      text: '📍 To find hospitals near you, I need your location. Please allow location access in the popup, then ask me again!\n\nYou can also visit the Hospitals page directly for the full nearby hospitals feature.',
      topicTag: 'resource_finder',
      agentUsed: 'Resource Finder',
    });
    requestLocation();
  }, [nearbyHospitals, hospitalStatus, requestLocation, addMsg, setVM]);

  // ── Text chat ───────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isProcessing) return;
    addMsg({ role: 'user', text });
    setInput('');
    setIsProcessing(true);
    setSuggestions([]);

    // Hospital query — handle locally with geolocation
    if (isHospitalQuery(text)) {
      setIsProcessing(false);
      handleHospitalQuery();
      return;
    }
    try {
      const { data } = await voiceAPI.chat(text, langRef.current, sessionHistoryRef.current.slice(-6), ttsEnabledRef.current);
      sessionHistoryRef.current = [...sessionHistoryRef.current.slice(-9), { user_message: text, ai_response: data.response }];
      addMsg({ role: 'ai', text: data.response, topicTag: data.topic_tag, agentUsed: data.agent_used, audioB64: data.audio_b64 });
      setCurrentAgent(data.agent_used || '');
      if (data.suggestions?.length) setSuggestions(data.suggestions);
      if (data.persona) setPersona(data.persona);
      if (ttsEnabledRef.current && data.audio_b64) playAudioB64(data.audio_b64);
      if (user) voiceAPI.getProgress().then(r => setProgress(r.data)).catch(() => {});
    } catch (err: any) {
      addMsg({ role: 'ai', text: `⚠️ ${extractError(err)}\n\nPlease consult a qualified healthcare professional.`, topicTag: 'general', agentUsed: 'Conversation Manager' });
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, user, playAudioB64, addMsg]);

  // ── Voice recording ─────────────────────────────────────────────────────────
  // All state reads go through refs — no stale closures possible
  const toggleVoice = useCallback(() => {
    const mode = voiceModeRef.current;

    if (mode === 'speaking') { stopAudio(); return; }

    if (mode === 'recording') {
      // Stop recorder — onstop fires asynchronously and handles the rest
      try { mediaRecorderRef.current?.stop(); } catch { setVM('idle'); }
      return;
    }

    if (mode === 'processing') return;

    // ── Start recording ───────────────────────────────────────────────────────
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        streamRef.current = stream;
        audioChunksRef.current = [];

        const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
          .find(m => MediaRecorder.isTypeSupported(m)) || '';

        let recorder: MediaRecorder;
        try {
          recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
        } catch {
          recorder = new MediaRecorder(stream);
        }
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        // onstop: wrapped in its own try/catch — errors here must NEVER propagate
        recorder.onstop = () => {
          // Release mic immediately
          try { streamRef.current?.getTracks().forEach(t => t.stop()); } catch {}
          streamRef.current = null;

          const chunks = audioChunksRef.current.slice();
          audioChunksRef.current = [];

          const blobMime = (recorder.mimeType || 'audio/webm').split(';')[0] || 'audio/webm';
          let audioBlob: Blob;
          try {
            audioBlob = new Blob(chunks, { type: blobMime });
          } catch {
            addMsg({ role: 'ai', text: 'Could not process recording. Please try again.', topicTag: 'general', agentUsed: 'Conversation Manager' });
            setVM('idle');
            return;
          }

          if (audioBlob.size < 500) {
            addMsg({ role: 'ai', text: 'Recording was too short. Please hold the button, speak clearly, then tap again to stop.', topicTag: 'general', agentUsed: 'Conversation Manager' });
            setVM('idle');
            return;
          }

          setVM('processing');

          // Run the async pipeline in a self-contained IIFE — errors here stay contained
          (async () => {
            try {
              const { data } = await voiceAPI.voiceChat(audioBlob, langRef.current, ttsEnabledRef.current);

              if (data.error === 'stt_failed' || !data.transcript) {
                addMsg({ role: 'ai', text: data.response || "I couldn't understand that. Please speak clearly or type your question.", topicTag: 'general', agentUsed: 'Conversation Manager' });
                if (data.suggestions?.length) setSuggestions(data.suggestions);
                setVM('idle');
                return;
              }

              setMessages(prev => [...prev,
                { id: genId(), role: 'user', text: `🎙️ ${data.transcript}`, timestamp: new Date() },
                { id: genId(), role: 'ai', text: data.response, topicTag: data.topic_tag, agentUsed: data.agent_used, audioB64: data.audio_b64, timestamp: new Date() } as Message,
              ]);
              setCurrentAgent(data.agent_used || '');
              if (data.suggestions?.length) setSuggestions(data.suggestions);
              if (data.persona) setPersona(data.persona);

              sessionHistoryRef.current = [
                ...sessionHistoryRef.current.slice(-9),
                { user_message: data.transcript, ai_response: data.response },
              ];

              if (ttsEnabledRef.current && data.audio_b64) {
                playAudioB64(data.audio_b64);
              } else {
                setVM('idle');
              }

              if (user) voiceAPI.getProgress().then(r => setProgress(r.data)).catch(() => {});

            } catch (err: any) {
              addMsg({ role: 'ai', text: extractError(err) || 'Voice processing failed. Please try again.', topicTag: 'general', agentUsed: 'Conversation Manager' });
              setVM('idle');
            }
          })();
        };

        recorder.start(250);
        setVM('recording');
      })
      .catch((err: any) => {
        const text = err?.name === 'NotAllowedError'
          ? 'Microphone access denied. Please allow microphone access in your browser settings.'
          : `Could not start recording: ${err?.message || 'Unknown error'}.`;
        addMsg({ role: 'ai', text, topicTag: 'general', agentUsed: 'Conversation Manager' });
        setVM('idle');
      });
  }, [stopAudio, setVM, playAudioB64, addMsg, user]);

  // ── Other actions ───────────────────────────────────────────────────────────
  const clearChat = useCallback(async () => {
    stopAudio();
    if (user) { try { await voiceAPI.clearHistory(); } catch {} }
    sessionHistoryRef.current = [];
    setMessages([]);
    setTimeout(initializeAssistant, 100);
  }, [stopAudio, user, initializeAssistant]);

  const savePreferences = useCallback(async (prefs: any) => {
    if (!user) return;
    try { await voiceAPI.updatePreferences(prefs); } catch {}
  }, [user]);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">

        {/* ── Sidebar ── */}
        <div className="xl:col-span-1 space-y-5">
          {/* Identity card */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            className="bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-500 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur">
                <Sparkles size={22} className="text-white" />
              </div>
              <div>
                <p className="font-black text-lg">MammoGuard</p>
                <p className="text-teal-100 text-xs">AI Health Companion</p>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-2 h-2 rounded-full ${voiceMode !== 'idle' ? 'bg-yellow-300 animate-pulse' : 'bg-emerald-300 animate-pulse'}`} />
              <span className="text-xs text-teal-100">
                {voiceMode === 'recording' ? 'Listening via Deepgram...'
                  : voiceMode === 'processing' ? 'Transcribing + thinking...'
                  : voiceMode === 'speaking' ? 'Speaking via ElevenLabs...'
                  : currentAgent ? `${currentAgent} active` : 'Ready to help'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {[['🧠', 'Groq LLM'], ['🎙️', 'Deepgram STT'], ['🔊', 'ElevenLabs TTS']].map(([icon, label]) => (
                <span key={label} className="text-[10px] bg-white/15 px-2 py-0.5 rounded-full text-teal-50 font-medium">{icon} {label}</span>
              ))}
            </div>
            {persona?.first_name && (
              <div className="bg-white/10 rounded-xl p-3 mt-3">
                <p className="text-xs text-teal-100">Personalized for</p>
                <p className="font-bold">{persona.first_name}</p>
              </div>
            )}
          </motion.div>

          {/* Voice Orb */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex flex-col items-center gap-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 self-start">Voice Mode</p>
            <VoiceOrb mode={voiceMode} onClick={toggleVoice} />
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center leading-relaxed">
              {voiceMode === 'idle' ? 'Tap mic → speak → tap again to stop → AI responds.' : ''}
            </p>
          </motion.div>

          {/* Awareness Score */}
          {user && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                  <TrendingUp size={15} className="text-teal-600" /> Awareness Score
                </p>
                <button onClick={() => setShowProgress(p => !p)} className="text-xs text-teal-600 dark:text-teal-400 hover:underline">
                  {showProgress ? 'Less' : 'Details'}
                </button>
              </div>
              <div className="flex items-center gap-4">
                <ProgressRing score={persona?.awareness_score || 0} />
                <div>
                  <p className="text-2xl font-black text-slate-800 dark:text-white">{persona?.awareness_score || 0}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">out of 100</p>
                  <p className="text-xs text-teal-600 dark:text-teal-400 mt-0.5">{progress?.total_conversations || 0} conversations</p>
                </div>
              </div>
              <AnimatePresence>
                {showProgress && progress && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="mt-4 space-y-1.5 overflow-hidden">
                    {progress.topics_completed.length === 0
                      ? <p className="text-xs text-slate-400">No topics yet. Start chatting!</p>
                      : progress.topics_completed.map(t => (
                        <div key={t} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                          <CheckCircle2 size={12} className="text-teal-500 flex-shrink-0" />
                          <span className="capitalize">{t.replace('_', ' ')}</span>
                        </div>
                      ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Quick Topics */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <p className="font-bold text-slate-800 dark:text-white text-sm mb-3 flex items-center gap-2">
              <Zap size={14} className="text-teal-600" /> Quick Topics
            </p>
            <div className="space-y-1.5">
              {QUICK_TOPICS.map(t => (
                <button key={t.label} onClick={() => sendMessage(t.query)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-900/20 hover:text-teal-700 dark:hover:text-teal-400 transition-all text-left border border-transparent hover:border-teal-200 dark:hover:border-teal-800">
                  <span className="text-teal-600 dark:text-teal-400">{t.icon}</span>
                  {t.label}
                  <ChevronRight size={11} className="ml-auto opacity-50" />
                </button>
              ))}
            </div>
          </motion.div>

          {/* Safety */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl p-4">
            <div className="flex items-start gap-2">
              <Info size={14} className="text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-700 dark:text-yellow-400 leading-relaxed">
                MammoGuard provides <strong>educational information only</strong>. Always consult a qualified healthcare professional.
              </p>
            </div>
          </motion.div>
        </div>

        {/* ── Chat Panel ── */}
        <div className="xl:col-span-3 flex flex-col">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col"
            style={{ height: '78vh', minHeight: 540 }}>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-700 to-emerald-500 rounded-xl flex items-center justify-center shadow">
                  <Sparkles size={18} className="text-white" />
                </div>
                <div>
                  <p className="font-bold text-slate-800 dark:text-white text-sm">MammoGuard AI</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">Groq · LLaMA 3.3-70B</span>
                    <span className="text-[10px] text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">Deepgram STT</span>
                    <span className="text-[10px] text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">ElevenLabs TTS</span>
                    {currentAgent && (
                      <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800">
                        {AGENT_ICONS[currentAgent]} {currentAgent}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 relative">
                <button onClick={() => setTtsEnabled(p => !p)} title={ttsEnabled ? 'Disable TTS' : 'Enable TTS'}
                  className={`p-2 rounded-xl transition-colors ${ttsEnabled ? 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400'}`}>
                  {ttsEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>
                {voiceMode === 'speaking' && (
                  <button onClick={stopAudio} className="p-2 rounded-xl bg-red-100 dark:bg-red-900/30 text-red-500 hover:bg-red-200 transition-colors">
                    <VolumeX size={15} />
                  </button>
                )}
                <button onClick={clearChat} title="Clear chat"
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 size={15} />
                </button>
                {user && (
                  <button onClick={() => setShowSettings(p => !p)}
                    className={`p-2 rounded-xl transition-colors ${showSettings ? 'bg-teal-100 dark:bg-teal-900/30 text-teal-700' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400'}`}>
                    <Settings size={15} />
                  </button>
                )}
                <AnimatePresence>
                  {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} onSave={savePreferences} />}
                </AnimatePresence>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide">
              <AnimatePresence initial={false}>
                {messages.map(msg => (
                  <motion.div key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                    className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-end`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow ${msg.role === 'ai' ? 'bg-gradient-to-br from-teal-700 to-emerald-500' : 'bg-slate-200 dark:bg-slate-600'}`}>
                      {msg.role === 'ai' ? <Sparkles size={14} className="text-white" /> : <User size={14} className="text-slate-500 dark:text-slate-300" />}
                    </div>
                    <div className={`flex flex-col gap-1 max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-line ${
                        msg.role === 'ai'
                          ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-slate-200 dark:border-slate-600'
                          : 'bg-teal-700 text-white rounded-br-sm'
                      }`}>
                        {msg.text}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {msg.topicTag && msg.topicTag !== 'general' && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize ${TOPIC_COLORS[msg.topicTag] || TOPIC_COLORS.general}`}>
                            {msg.topicTag.replace('_', ' ')}
                          </span>
                        )}
                        {msg.role === 'ai' && (
                          <button onClick={() => msg.audioB64 ? playAudioB64(msg.audioB64) : replayTTS(msg.text)}
                            disabled={voiceMode === 'speaking' || voiceMode === 'processing'}
                            className="p-0.5 text-slate-300 dark:text-slate-600 hover:text-teal-600 dark:hover:text-teal-400 transition-colors disabled:opacity-30"
                            title="Play voice">
                            <Volume2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isProcessing && <TypingIndicator />}
              <div ref={chatEndRef} />
            </div>

            {/* Suggestions */}
            <AnimatePresence>
              {suggestions.length > 0 && !isProcessing && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide flex-shrink-0">
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => sendMessage(s)}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-400 rounded-xl border border-teal-200 dark:border-teal-800 text-xs font-medium transition-all">
                      <Star size={10} className="opacity-70" />{s}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input Bar */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-700 flex-shrink-0">
              <div className="flex items-center gap-2">
                <motion.button
                  onClick={toggleVoice}
                  disabled={voiceMode === 'processing'}
                  whileTap={{ scale: 0.93 }}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow flex-shrink-0 ${
                    voiceMode === 'recording' ? 'bg-red-500 hover:bg-red-600 text-white'
                    : voiceMode === 'speaking' ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                    : voiceMode === 'processing' ? 'bg-slate-300 text-white cursor-not-allowed'
                    : 'bg-gradient-to-br from-teal-700 to-emerald-500 hover:from-teal-800 hover:to-emerald-600 text-white'
                  }`}
                  title={voiceMode === 'recording' ? 'Stop & transcribe' : voiceMode === 'speaking' ? 'Stop speaking' : 'Start voice'}
                >
                  {voiceMode === 'processing' ? <Loader2 size={18} className="animate-spin" />
                   : voiceMode === 'recording' ? <MicOff size={18} />
                   : voiceMode === 'speaking' ? <VolumeX size={18} />
                   : <Mic size={18} />}
                </motion.button>
                <div className="flex-1">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                    placeholder={
                      voiceMode === 'recording' ? '🎙️ Recording...'
                      : voiceMode === 'processing' ? '⏳ Processing...'
                      : voiceMode === 'speaking' ? '🔊 Speaking...'
                      : 'Ask MammoGuard anything about breast health...'
                    }
                    disabled={isProcessing || voiceMode !== 'idle'}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white dark:focus:bg-slate-600 text-sm transition-all disabled:opacity-60"
                  />
                </div>
                <button onClick={() => sendMessage(input)} disabled={isProcessing || !input.trim() || voiceMode !== 'idle'}
                  className="w-11 h-11 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-colors shadow flex-shrink-0">
                  <Send size={16} />
                </button>
              </div>
              {voiceMode !== 'idle' && (
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${voiceMode === 'recording' ? 'bg-red-500 animate-pulse' : voiceMode === 'speaking' ? 'bg-emerald-500 animate-pulse' : 'bg-yellow-500 animate-pulse'}`} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {voiceMode === 'recording' ? 'Recording... tap mic again to stop'
                    : voiceMode === 'processing' ? 'Deepgram transcribing → Groq → ElevenLabs...'
                    : 'Speaking — tap mic or stop button to interrupt'}
                  </span>
                </div>
              )}
            </div>
          </motion.div>

          {/* Badge row */}
          <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
            {['🧠 Groq LLaMA 3.3-70B', '🎙️ Deepgram Nova-2', '🔊 ElevenLabs TTS', '🌐 EN·TA·HI·TE·KN·ML·BN·MR'].map(label => (
              <span key={label} className="text-[11px] text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Export wrapped in ErrorBoundary ───────────────────────────────────────────
export default function VoiceAssistant() {
  return (
    <VoiceErrorBoundary>
      <VoiceAssistantInner />
    </VoiceErrorBoundary>
  );
}
