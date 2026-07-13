import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Activity, Shield, Hospital, Calendar, ArrowRight,
  Brain, Mic, Bell, Map, CheckCircle, TrendingUp, Star
} from 'lucide-react';
import { Card, Badge } from '../components/ui';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 2000;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target]);
  return <span>{count.toLocaleString()}{suffix}</span>;
}

const features = [
  { icon: <Brain size={22} />, title: 'AI Risk Assessment', desc: 'Personalized risk scoring powered by advanced AI algorithms', path: '/risk', color: 'from-teal-500 to-emerald-400' },
  { icon: <Activity size={22} />, title: 'Symptom Checker', desc: 'Comprehensive symptom analysis with severity categorization', path: '/symptoms', color: 'from-blue-500 to-teal-400' },
  { icon: <Map size={22} />, title: 'Hospital Finder', desc: 'Discover certified screening centers near your location', path: '/hospitals', color: 'from-emerald-500 to-teal-400' },
  { icon: <Mic size={22} />, title: 'Voice AI Assistant', desc: 'Multilingual voice-powered health guidance system', path: '/voice', color: 'from-violet-500 to-blue-400' },
  { icon: <Bell size={22} />, title: 'Smart Reminders', desc: 'Automated email, calendar & voice reminders for screenings', path: '/reminders', color: 'from-orange-500 to-yellow-400' },
  { icon: <TrendingUp size={22} />, title: 'Health Tracking', desc: 'Complete follow-up tracking with visual health timeline', path: '/followup', color: 'from-teal-600 to-navy-700' },
];

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative min-h-[92vh] flex items-center overflow-hidden">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?w=1800&q=80')`,
          }}
        />
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/70 to-slate-900/40 dark:from-black/90 dark:via-black/75 dark:to-black/50" />
        {/* Subtle teal tint overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-teal-900/30 via-transparent to-transparent" />

        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative">
          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-300 text-sm font-medium mb-6"
            >
              <Shield size={14} />
              AI-Powered Multilingual Breast Cancer Screening Navigator
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight text-white mb-6"
            >
              {t('hero.headline').split(' ').slice(0, 2).join(' ')}{' '}
              <span className="gradient-text">{t('hero.headline').split(' ').slice(2).join(' ')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-slate-200 leading-relaxed mb-8 max-w-lg"
            >
              {t('hero.subheadline')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap gap-4"
            >
              <Link to="/risk" className="btn-primary flex items-center gap-2 text-base">
                <Activity size={18} />
                {t('hero.cta_risk')}
                <ArrowRight size={16} />
              </Link>
              <Link to="/videos" className="btn-outline flex items-center gap-2 text-base">
                <Shield size={18} />
                {t('hero.cta_videos')}
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="flex flex-wrap items-center gap-6 mt-10"
            >
              {[
                'HIPAA Compliant',
                'Multilingual AI',
                'Free to Use',
              ].map(tag => (
                <div key={tag} className="flex items-center gap-2 text-sm text-slate-300">
                  <CheckCircle size={14} className="text-emerald-400" />
                  {tag}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Hero Illustration */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="hidden lg:flex justify-center"
          >
            <div className="relative w-full max-w-md">
              {/* Main card */}
              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="glass-card relative z-10 bg-white/10 backdrop-blur-xl border border-white/20"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center shadow-lg">
                    <Brain size={22} className="text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-white">AI Risk Analysis</p>
                    <p className="text-xs text-slate-300">Processing your health data...</p>
                  </div>
                  <Badge variant="emerald" className="ml-auto">Live</Badge>
                </div>

                <div className="space-y-3 mb-6">
                  {[
                    { label: 'Age Factor', value: 72, color: 'bg-teal-500' },
                    { label: 'Lifestyle Score', value: 88, color: 'bg-emerald-500' },
                    { label: 'Genetic Risk', value: 45, color: 'bg-blue-500' },
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs text-slate-200 mb-1">
                        <span>{item.label}</span>
                        <span className="font-semibold">{item.value}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.value}%` }}
                          transition={{ duration: 1.5, delay: 0.8 }}
                          className={`h-full rounded-full ${item.color}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between p-4 bg-emerald-500/20 border border-emerald-400/30 rounded-xl">
                  <div>
                    <p className="text-xs text-slate-300">Overall Risk Score</p>
                    <p className="text-2xl font-black text-emerald-400">Low Risk</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-300">Next Screening</p>
                    <p className="font-semibold text-white">In 6 months</p>
                  </div>
                </div>
              </motion.div>

              {/* Floating cards */}
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute -top-6 -right-6 bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4 shadow-xl z-20"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Hospital size={14} className="text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">3 Hospitals</p>
                    <p className="text-xs text-slate-300">Nearby</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
                className="absolute -bottom-4 -left-6 bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4 shadow-xl z-20"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-teal-100 rounded-xl flex items-center justify-center">
                    <Calendar size={14} className="text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Next Appt.</p>
                    <p className="text-xs text-slate-300">Dec 15, 2025</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                className="absolute top-1/3 -left-10 bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-3 shadow-xl z-20"
              >
                <div className="flex items-center gap-1.5">
                  <Star size={12} className="text-yellow-500 fill-yellow-500" />
                  <p className="text-xs font-semibold text-white">4.9/5 Rating</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-gradient-to-r from-teal-700 to-navy-800">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            {[
              { icon: <Shield size={28} />, value: 50000, suffix: '+', label: t('stats.educated') },
              { icon: <Activity size={28} />, value: 12500, suffix: '+', label: t('stats.assessments') },
              { icon: <Hospital size={28} />, value: 850, suffix: '+', label: t('stats.hospitals') },
              { icon: <Calendar size={28} />, value: 30000, suffix: '+', label: t('stats.appointments') },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="p-6"
              >
                <div className="flex justify-center mb-3 opacity-80">{stat.icon}</div>
                <p className="text-4xl font-black mb-1">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-teal-100 text-sm font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-background dark:bg-dark">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <Badge variant="teal" className="mb-4 text-sm px-4 py-1.5">Complete Platform</Badge>
            <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-4">
              Everything You Need for <span className="gradient-text">Breast Health</span>
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-lg max-w-2xl mx-auto">
              A comprehensive AI-powered platform designed for early detection and continuous monitoring.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Link to={feat.path}>
                  <Card hover className="group h-full">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.color} flex items-center justify-center text-white shadow-md mb-4 group-hover:scale-110 transition-transform`}>
                      {feat.icon}
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-lg mb-2">{feat.title}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{feat.desc}</p>
                    <div className="flex items-center gap-1 mt-4 text-teal-600 dark:text-teal-400 text-sm font-medium group-hover:gap-2 transition-all">
                      {t('common.learn_more')} <ArrowRight size={14} />
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-gradient-to-br from-teal-50 to-blue-50 dark:from-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card"
          >
            <div className="w-16 h-16 bg-gradient-to-br from-teal-600 to-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
              <Shield size={28} className="text-white" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-4">
              Start Your <span className="gradient-text">Screening Journey</span> Today
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-8 text-lg">
              Take the first step towards proactive breast health management. It's free, fast, and could save your life.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/risk" className="btn-primary flex items-center gap-2">
                <Activity size={18} />
                {t('hero.cta_risk')}
              </Link>
              <Link to="/dashboard" className="btn-outline flex items-center gap-2">
                View Dashboard
                <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
