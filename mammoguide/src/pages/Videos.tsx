import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, BookmarkPlus, Maximize2, Subtitles, Globe2, Sparkles, X, BookmarkCheck } from 'lucide-react';
import { Badge, PageWrapper, SectionHeader } from '../components/ui';

const categories = ['All', 'Self Examination Guide', 'Breast Cancer Symptoms', 'Mammography Guide', 'Screening Journey'];

const videos = [
  {
    id: 1, category: 'Self Examination Guide',
    title: 'Complete Breast Self-Exam Guide',
    desc: 'Step-by-step guide to performing a thorough monthly breast self-examination at home.',
    duration: '8:32', lang: 'EN | TA | HI', thumbnail: '🤲',
    gradient: 'from-teal-600 to-emerald-500', ai: true,
    youtubeId: '-ygucOBbKJA',
  },
  {
    id: 2, category: 'Breast Cancer Symptoms',
    title: 'Recognizing Early Warning Signs',
    desc: 'Learn to identify subtle and obvious breast cancer symptoms with visual demonstrations.',
    duration: '12:15', lang: 'EN | TA | HI | TE', thumbnail: '🔍',
    gradient: 'from-blue-600 to-teal-500', ai: true,
    youtubeId: 'cz5kCdPft2s',
    isShort: true,
  },
  {
    id: 3, category: 'Mammography Guide',
    title: 'Your First Mammogram: What to Expect',
    desc: 'A calming walkthrough of the mammography procedure, preparation, and post-screening steps.',
    duration: '10:45', lang: 'EN | HI | BN', thumbnail: '📡',
    gradient: 'from-violet-600 to-blue-500', ai: true,
    youtubeId: 'FRTY6G0vIgs',
  },
  {
    id: 4, category: 'Screening Journey',
    title: 'Complete Breast Cancer Screening Journey',
    desc: 'From initial symptoms to final diagnosis – a comprehensive overview of the screening process.',
    duration: '18:20', lang: 'EN | TA | HI | TE | KN', thumbnail: '🛤️',
    gradient: 'from-emerald-600 to-teal-500', ai: false,
    youtubeId: 'jidQBGt-6_I',
    isShort: true,
  },
  {
    id: 5, category: 'Self Examination Guide',
    title: 'Advanced Self-Exam Techniques',
    desc: 'Advanced techniques for thorough monthly self-examination including lymph node checking.',
    duration: '7:18', lang: 'EN | ML | MR', thumbnail: '💪',
    gradient: 'from-orange-500 to-yellow-400', ai: true,
    youtubeId: '77mfZXAi3YI',
  },
];

type Video = typeof videos[0];

// ── Video Player Modal ────────────────────────────────────────────────────────
function VideoModal({
  video,
  showCaptions,
  onClose,
}: {
  video: Video;
  showCaptions: boolean;
  onClose: () => void;
}) {
  const ccParam = showCaptions ? '&cc_load_policy=1&cc_lang_pref=en' : '';
  const src = `https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0&playsinline=1${ccParam}`;
  const isShort = (video as any).isShort === true;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-4xl bg-black rounded-2xl overflow-hidden shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900">
            <div className="flex items-center gap-2">
              {video.ai && (
                <span className="flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-medium">
                  <Sparkles size={10} /> AI Generated
                </span>
              )}
              <span className="text-white font-semibold text-sm truncate max-w-xs">{video.title}</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* YouTube iframe — Shorts use portrait ratio */}
          <div className="relative w-full" style={{ paddingBottom: isShort ? '177.78%' : '56.25%' }}>
            <iframe
              src={src}
              title={video.title}
              className="absolute inset-0 w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2 bg-slate-900 text-slate-400 text-xs">
            <span className="flex items-center gap-1"><Globe2 size={11} /> {video.lang}</span>
            <span>{video.duration}</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Videos() {
  useTranslation();
  const [activeCategory, setActiveCategory] = useState('All');
  const [saved, setSaved] = useState<number[]>([]);
  const [playing, setPlaying] = useState<Video | null>(null);
  const [captionsFor, setCaptionsFor] = useState<number[]>([]);

  const filtered = activeCategory === 'All' ? videos : videos.filter(v => v.category === activeCategory);

  const openVideo = (video: Video) => setPlaying(video);
  const closeVideo = () => setPlaying(null);

  const toggleSave = (id: number) =>
    setSaved(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const toggleCaptions = (id: number) =>
    setCaptionsFor(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const openFullscreen = (video: Video) => {
    const isShort = (video as any).isShort === true;
    const url = isShort
      ? `https://youtube.com/shorts/${video.youtubeId}`
      : `https://www.youtube.com/watch?v=${video.youtubeId}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="AI Screening Video Center"
        subtitle="AI-generated multilingual educational videos for comprehensive breast cancer awareness"
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-3 mb-8 justify-center">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeCategory === cat
                ? 'bg-teal-700 text-white shadow-md shadow-teal-200 dark:shadow-teal-900/30'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map((video, i) => (
          <motion.div
            key={video.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="group"
          >
            <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">

              {/* Thumbnail — clickable */}
              <button
                onClick={() => openVideo(video)}
                className="relative h-44 w-full bg-gradient-to-br flex items-center justify-center focus:outline-none"
                style={{ background: '' }}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${video.gradient}`} />
                <span className="relative text-5xl z-10">{video.thumbnail}</span>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-all duration-300 flex items-center justify-center z-20">
                  <div className="w-14 h-14 bg-white/90 rounded-full flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100">
                    <Play size={22} className="text-teal-700 ml-1" />
                  </div>
                </div>
                <div className="absolute top-3 left-3 flex gap-2 z-30">
                  {video.ai && (
                    <Badge variant="emerald" className="text-xs">
                      <Sparkles size={10} /> AI Generated
                    </Badge>
                  )}
                </div>
                <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded-lg font-medium z-30">
                  {video.duration}
                </div>
              </button>

              {/* Content */}
              <div className="p-4">
                <Badge variant="slate" className="text-xs mb-2">{video.category}</Badge>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-2 line-clamp-2 leading-snug">
                  {video.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                  {video.desc}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
                  <Globe2 size={12} />
                  <span>{video.lang}</span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Watch */}
                  <button
                    onClick={() => openVideo(video)}
                    className="flex-1 flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 active:scale-95 text-white text-xs font-semibold py-2.5 rounded-xl transition-all"
                  >
                    <Play size={13} /> Watch
                  </button>

                  {/* Bookmark */}
                  <button
                    onClick={() => toggleSave(video.id)}
                    title={saved.includes(video.id) ? 'Saved' : 'Save video'}
                    className={`p-2.5 rounded-xl border transition-all ${
                      saved.includes(video.id)
                        ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20'
                        : 'border-slate-200 dark:border-slate-600 text-slate-500 hover:border-teal-400 hover:text-teal-600'
                    }`}
                  >
                    {saved.includes(video.id) ? <BookmarkCheck size={15} /> : <BookmarkPlus size={15} />}
                  </button>

                  {/* Captions toggle */}
                  <button
                    onClick={() => toggleCaptions(video.id)}
                    title={captionsFor.includes(video.id) ? 'Captions ON' : 'Captions OFF'}
                    className={`p-2.5 rounded-xl border transition-all ${
                      captionsFor.includes(video.id)
                        ? 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-slate-200 dark:border-slate-600 text-slate-500 hover:border-blue-400 hover:text-blue-600'
                    }`}
                  >
                    <Subtitles size={15} />
                  </button>

                  {/* Fullscreen / open in YouTube */}
                  <button
                    onClick={() => openFullscreen(video)}
                    title="Open on YouTube"
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-500 hover:border-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all"
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Video Modal */}
      {playing && (
        <VideoModal
          video={playing}
          showCaptions={captionsFor.includes(playing.id)}
          onClose={closeVideo}
        />
      )}
    </PageWrapper>
  );
}
