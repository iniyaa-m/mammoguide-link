import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { CheckCircle, Clock, XCircle, Circle, TrendingUp, Plus, Loader2 } from 'lucide-react';
import { Card, Badge, ProgressBar, PageWrapper, SectionHeader } from '../components/ui';
import { followupsAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

interface FollowUp {
  id: string;
  last_screening_date?: string;
  next_screening_date?: string;
  screening_type?: string;
  status: string;
  result?: string;
  notes?: string;
  doctor_name?: string;
  created_at: string;
}

interface Progress {
  total: number;
  completed: number;
  missed: number;
  pending: number;
  rate: number;
}

const statusConfig = {
  completed: { icon: <CheckCircle size={20} />, bg: 'bg-emerald-500', badge: 'emerald' as const },
  upcoming:  { icon: <Clock size={20} />,       bg: 'bg-blue-500',    badge: 'navy'    as const },
  missed:    { icon: <XCircle size={20} />,     bg: 'bg-red-500',     badge: 'red'     as const },
  pending:   { icon: <Circle size={20} />,      bg: 'bg-slate-400',   badge: 'slate'   as const },
};

export default function FollowUp() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [timeline, setTimeline]   = useState<any[]>([]);
  const [progress, setProgress]   = useState<Progress | null>(null);
  const [loading, setLoading]     = useState(true);
  const [adding, setAdding]       = useState(false);

  const fetchData = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data } = await followupsAPI.getAll();
      setFollowups(data.followups || []);
      setTimeline(data.timeline || []);
      setProgress(data.progress || null);
    } catch {
      setFollowups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  const addFollowUp = async () => {
    if (!user) return;
    setAdding(true);
    try {
      await followupsAPI.create({
        screening_type: 'Self-Examination',
        last_screening_date: new Date().toISOString().split('T')[0],
        next_screening_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        status: 'pending',
      });
      await fetchData();
    } finally {
      setAdding(false);
    }
  };

  const markDone = async (id: string) => {
    await followupsAPI.update(id, { status: 'completed' });
    await fetchData();
  };

  const p = progress;
  const stats = [
    { label: 'Screenings Completed', value: p?.completed ?? 0, total: Math.max(p?.total ?? 1, 1), color: 'bg-emerald-500' },
    { label: 'Missed Appointments',  value: p?.missed    ?? 0, total: Math.max(p?.total ?? 1, 1), color: 'bg-red-500' },
    { label: 'Pending Follow-Ups',   value: p?.pending   ?? 0, total: Math.max(p?.total ?? 1, 1), color: 'bg-blue-500' },
    { label: 'Completion Rate',      value: p?.rate      ?? 0, total: 100, color: 'bg-teal-500', suffix: '%' },
  ];

  const displayTimeline = timeline.length > 0
    ? timeline
    : followups.map(f => ({
        id: f.id,
        date: f.last_screening_date || f.created_at,
        title: f.screening_type || 'Screening',
        status: f.status,
        result: f.result,
        doctor: f.doctor_name,
        notes: f.notes,
      }));

  if (!user) {
    return (
      <PageWrapper className="max-w-lg text-center">
        <TrendingUp size={48} className="mx-auto mb-4 text-teal-600 opacity-50" />
        <p className="text-slate-500 dark:text-slate-400">Sign in to view your follow-up tracking.</p>
      </PageWrapper>
    );
  }

  if (loading) {
    return (
      <PageWrapper>
        <div className="flex justify-center py-32">
          <Loader2 size={36} className="animate-spin text-teal-600" />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <SectionHeader title={t('followup.title')} subtitle={t('followup.subtitle')} />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="text-center">
              <p className="text-3xl font-black text-slate-800 dark:text-white mb-1">{s.value}{(s as any).suffix ?? ''}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{s.label}</p>
              <ProgressBar value={s.value} max={s.total} color={s.color} animated />
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Overall Progress */}
      <Card className="mb-10">
        <div className="flex items-center gap-3 mb-5">
          <TrendingUp size={20} className="text-teal-600" />
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">{t('followup.progress')}</h2>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-slate-600 dark:text-slate-400">Overall screening adherence</span>
          <span className="text-sm font-bold text-teal-700 dark:text-teal-400">{p?.rate ?? 0}%</span>
        </div>
        <ProgressBar value={p?.rate ?? 0} max={100} animated color="bg-teal-500" />
        <div className="flex justify-between text-xs text-slate-400 mt-2">
          <span>{p?.completed ?? 0} / {p?.total ?? 0} screenings completed</span>
          <span>{(p?.rate ?? 0) >= 70 ? 'On Track ✓' : 'Needs Attention'}</span>
        </div>
      </Card>

      {/* Timeline */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Screening Timeline</h2>
        <button
          onClick={addFollowUp}
          disabled={adding}
          className="flex items-center gap-2 btn-primary text-sm px-4 py-2 disabled:opacity-50"
        >
          {adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
          Add Follow-Up
        </button>
      </div>

      {displayTimeline.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Clock size={48} className="mx-auto mb-3 opacity-50" />
          <p className="font-medium">No follow-up records yet</p>
          <p className="text-sm mt-1">Add your first follow-up above to start tracking</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-700" />
          <div className="space-y-6">
            {displayTimeline.map((event: any, i: number) => {
              const sc = statusConfig[event.status as keyof typeof statusConfig] || statusConfig.pending;
              return (
                <motion.div
                  key={event.id || i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="flex gap-6"
                >
                  <div className={`relative z-10 w-12 h-12 rounded-full ${sc.bg} flex items-center justify-center text-white flex-shrink-0 shadow-md`}>
                    {sc.icon}
                  </div>
                  <Card className="flex-1">
                    <div className="flex items-start justify-between mb-2 gap-3">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white">{event.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {event.date
                            ? new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                            : ''}
                          {event.doctor ? ` · ${event.doctor}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant={sc.badge}>{event.result || event.status}</Badge>
                        {event.status === 'pending' && (
                          <button
                            onClick={() => markDone(event.id)}
                            className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-medium"
                          >
                            Mark Done
                          </button>
                        )}
                      </div>
                    </div>
                    {event.notes && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{event.notes}</p>
                    )}
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
