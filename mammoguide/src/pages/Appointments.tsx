import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Card, Badge, PageWrapper, SectionHeader } from '../components/ui';
import { appointmentsAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

interface Appointment {
  id: string;
  hospital_name: string;
  appointment_type: string;
  appointment_date: string;
  appointment_time: string;
  doctor_name?: string;
  status: string;
  calendar_event_link?: string;
}

const statusConfig = {
  upcoming:  { label: 'Upcoming',  icon: <AlertCircle size={14} />, badge: 'navy' as const },
  completed: { label: 'Completed', icon: <CheckCircle size={14} />, badge: 'emerald' as const },
  missed:    { label: 'Missed',    icon: <XCircle size={14} />,     badge: 'red' as const },
  cancelled: { label: 'Cancelled', icon: <XCircle size={14} />,     badge: 'slate' as const },
};

export default function Appointments() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchAppointments = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const params = filter !== 'all' ? filter : undefined;
      const { data } = await appointmentsAPI.getAll(params);
      setAppointments(data);
    } catch {
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(); }, [user, filter]);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await appointmentsAPI.updateStatus(id, status);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } finally {
      setUpdating(null);
    }
  };

  return (
    <PageWrapper>
      <SectionHeader title={t('nav.appointments')} subtitle="Manage all your breast health appointments in one place" />

      <div className="flex flex-wrap gap-3 mb-8">
        {['all', 'upcoming', 'completed', 'missed'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${
              filter === f ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400'
            }`}>
            {f}
          </button>
        ))}
      </div>

      {!user && (
        <div className="text-center py-16 text-slate-400">
          <Calendar size={48} className="mx-auto mb-3 opacity-50" />
          <p className="font-medium">Sign in to view your appointments</p>
        </div>
      )}

      {user && loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-teal-600" />
        </div>
      )}

      {user && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {appointments.length === 0 && (
            <div className="col-span-2 text-center py-16 text-slate-400">
              <Calendar size={48} className="mx-auto mb-3 opacity-50" />
              <p className="font-medium">No appointments found</p>
              <p className="text-sm mt-1">Book an appointment from the Hospitals page</p>
            </div>
          )}
          {appointments.map((apt, i) => {
            const status = statusConfig[apt.status as keyof typeof statusConfig] || statusConfig.upcoming;
            return (
              <motion.div key={apt.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Card hover className="h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center">
                      <Calendar size={22} className="text-white" />
                    </div>
                    <Badge variant={status.badge}>{status.label}</Badge>
                  </div>
                  <h3 className="font-bold text-slate-800 dark:text-white mb-1">{apt.hospital_name}</h3>
                  <p className="text-sm text-teal-600 dark:text-teal-400 font-medium mb-2">{apt.appointment_type}</p>
                  {apt.doctor_name && <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">👩‍⚕️ {apt.doctor_name}</p>}
                  <div className="flex flex-col gap-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-teal-600" />
                      {new Date(apt.appointment_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                    <div className="flex items-center gap-2"><Clock size={14} className="text-blue-600" />{apt.appointment_time}</div>
                  </div>
                  {apt.calendar_event_link && (
                    <a href={apt.calendar_event_link} target="_blank" rel="noreferrer"
                      className="block mb-3 text-xs text-teal-600 dark:text-teal-400 hover:underline">
                      📅 View in Google Calendar
                    </a>
                  )}
                  {apt.status === 'upcoming' && (
                    <div className="flex gap-3">
                      <button onClick={() => updateStatus(apt.id, 'completed')} disabled={updating === apt.id}
                        className="flex-1 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-all disabled:opacity-50">
                        {updating === apt.id ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Confirm'}
                      </button>
                      <button onClick={() => updateStatus(apt.id, 'cancelled')} disabled={updating === apt.id}
                        className="flex-1 py-2 rounded-xl border border-red-300 text-red-600 text-sm font-semibold hover:bg-red-50 transition-all disabled:opacity-50">
                        Cancel
                      </button>
                    </div>
                  )}
                  {apt.status === 'missed' && (
                    <button onClick={() => updateStatus(apt.id, 'upcoming')}
                      className="w-full py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-all">
                      Reschedule
                    </button>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </PageWrapper>
  );
}
