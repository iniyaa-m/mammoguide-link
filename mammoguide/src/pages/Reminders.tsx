import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Mail, Calendar, Phone, Bell, CheckCircle, Clock, Loader2, AlertCircle } from 'lucide-react';
import { Card, Badge, PageWrapper, SectionHeader } from '../components/ui';
import { remindersAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

interface Reminder {
  id: string;
  risk_level: string;
  reminder_type: string;
  message: string;
  email_sent: boolean;
  calendar_created: boolean;
  voice_call_triggered: boolean;
  created_at: string;
}

const reminderTypes = [
  { key: 'email',      icon: <Mail size={24} />,     color: 'from-blue-500 to-teal-400',   title: 'Email Reminder',       desc: 'Receive reminders via email before your scheduled screening.',              risks: ['Low', 'Medium', 'High'] },
  { key: 'calendar',   icon: <Calendar size={24} />, color: 'from-teal-500 to-emerald-400', title: 'Calendar Reminder',    desc: 'Auto-add appointments to Google Calendar or Apple Calendar.',            risks: ['Medium', 'High'] },
  { key: 'voice_call', icon: <Phone size={24} />,    color: 'from-violet-500 to-blue-400', title: 'Voice Call Reminder',  desc: 'Receive automated voice call reminders in your preferred language.',      risks: ['High'] },
];

const riskLogic = [
  { risk: 'Low Risk',    color: 'bg-emerald-500', types: ['Email'],                          badge: 'emerald' as const },
  { risk: 'Medium Risk', color: 'bg-yellow-500',  types: ['Email', 'Calendar'],              badge: 'yellow'  as const },
  { risk: 'High Risk',   color: 'bg-red-500',     types: ['Email', 'Calendar', 'Voice Call'], badge: 'red'    as const },
];

const typeIcon: Record<string, React.ReactNode> = {
  email:      <Mail size={16} className="text-blue-600" />,
  calendar:   <Calendar size={16} className="text-teal-600" />,
  voice_call: <Phone size={16} className="text-violet-600" />,
};

export default function Reminders() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedRisk, setSelectedRisk] = useState('Low');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    remindersAPI.getAll()
      .then(res => setReminders(res.data))
      .catch(() => setReminders([]))
      .finally(() => setLoading(false));
  }, [user]);

  const createReminder = async () => {
    if (!user) { setError('Please sign in to create reminders.'); return; }
    setCreating(true);
    setError('');
    setResult(null);
    try {
      const { data } = await remindersAPI.create({ risk_level: selectedRisk });
      setResult(data);
      const { data: updated } = await remindersAPI.getAll();
      setReminders(updated);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to create reminder.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <PageWrapper>
      <SectionHeader title={t('reminders.title')} subtitle={t('reminders.subtitle')} />

      {/* Reminder Types */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {reminderTypes.map((type, i) => (
          <motion.div key={type.key} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
            <Card className="h-full">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${type.color} flex items-center justify-center text-white shadow-md mb-4`}>{type.icon}</div>
              <h3 className="font-bold text-slate-800 dark:text-white mb-2">{type.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-3">{type.desc}</p>
              <div className="flex flex-wrap gap-1.5">
                {type.risks.map(r => (
                  <Badge key={r} variant={r === 'High' ? 'red' : r === 'Medium' ? 'yellow' : 'emerald'} className="text-xs">{r} Risk</Badge>
                ))}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Risk Logic */}
      <Card className="mb-10">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Risk-Based Reminder Logic</h2>
        <div className="space-y-3">
          {riskLogic.map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <div className={`w-3 h-10 rounded-full ${item.color} flex-shrink-0`} />
                <div className="flex-1">
                  <Badge variant={item.badge} className="mb-2">{item.risk}</Badge>
                  <div className="flex flex-wrap gap-3">
                    {item.types.map(type => (
                      <div key={type} className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                        <CheckCircle size={14} className="text-emerald-500" />{type} Reminder
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Create Reminder */}
      <Card className="mb-10">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-5">Create New Reminder</h2>
        <div className="flex flex-wrap gap-3 mb-5">
          {['Low', 'Medium', 'High'].map(r => (
            <button key={r} onClick={() => setSelectedRisk(r)}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                selectedRisk === r ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400' : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400'
              }`}>
              {r} Risk
            </button>
          ))}
        </div>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </div>
        )}
        {result && (
          <div className="mb-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-sm">
            <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-2">✅ Reminders triggered!</p>
            <div className="flex flex-wrap gap-3 text-slate-600 dark:text-slate-400">
              {result.email_sent        && <span className="flex items-center gap-1"><Mail size={13} /> Email sent</span>}
              {result.calendar_created  && <span className="flex items-center gap-1"><Calendar size={13} /> Calendar added</span>}
              {result.voice_call_triggered && <span className="flex items-center gap-1"><Phone size={13} /> Voice call triggered</span>}
            </div>
          </div>
        )}
        <button onClick={createReminder} disabled={creating || !user}
          className="btn-primary flex items-center gap-2 disabled:opacity-50">
          {creating ? <><Loader2 size={18} className="animate-spin" /> Creating...</> : <><Bell size={18} /> Create Reminder</>}
        </button>
        {!user && <p className="text-xs text-slate-400 mt-2">Sign in to create reminders</p>}
      </Card>

      {/* Reminder History */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">{t('reminders.upcoming')}</h2>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 size={28} className="animate-spin text-teal-600" /></div>
      ) : reminders.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <Bell size={40} className="mx-auto mb-3 opacity-50" />
          <p className="font-medium">No reminders yet</p>
          <p className="text-sm mt-1">Create your first reminder above</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reminders.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                  {typeIcon[r.reminder_type.split(',')[0]] || <Bell size={16} className="text-teal-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 dark:text-white text-sm truncate">{r.message}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Clock size={11} />{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    {r.email_sent        && <span className="flex items-center gap-1"><Mail size={11} className="text-blue-500" /> Email</span>}
                    {r.calendar_created  && <span className="flex items-center gap-1"><Calendar size={11} className="text-teal-500" /> Calendar</span>}
                    {r.voice_call_triggered && <span className="flex items-center gap-1"><Phone size={11} className="text-violet-500" /> Voice</span>}
                  </div>
                </div>
                <Badge variant={r.risk_level === 'High' ? 'red' : r.risk_level === 'Medium' ? 'yellow' : 'emerald'}>
                  {r.risk_level}
                </Badge>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}
