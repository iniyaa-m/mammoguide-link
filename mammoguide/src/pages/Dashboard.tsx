import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Activity, Shield, Hospital, Bell, ArrowRight, TrendingUp, Calendar, AlertCircle, Mic, Loader2 } from 'lucide-react';
import { Card, Badge, ProgressBar, PageWrapper } from '../components/ui';
import { dashboardAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

const riskTrend = [
  { month: 'Jul', low: 60, medium: 25, high: 15 },
  { month: 'Aug', low: 55, medium: 30, high: 15 },
  { month: 'Sep', low: 65, medium: 22, high: 13 },
  { month: 'Oct', low: 70, medium: 20, high: 10 },
  { month: 'Nov', low: 72, medium: 18, high: 10 },
  { month: 'Dec', low: 75, medium: 17, high: 8  },
];

const weeklyApt = [
  { week: 'W1', completed: 12, upcoming: 5, missed: 2 },
  { week: 'W2', completed: 18, upcoming: 8, missed: 1 },
  { week: 'W3', completed: 15, upcoming: 12, missed: 3 },
  { week: 'W4', completed: 22, upcoming: 10, missed: 2 },
];

const quickActions = [
  { icon: <Activity size={18} />, label: 'Assess Risk',   path: '/risk',      color: 'from-teal-600 to-emerald-500' },
  { icon: <Hospital size={18} />, label: 'Find Hospital', path: '/hospitals', color: 'from-blue-600 to-teal-500' },
  { icon: <Mic size={18} />,      label: 'Voice AI',      path: '/voice',     color: 'from-violet-600 to-blue-500' },
  { icon: <Bell size={18} />,     label: 'Reminders',     path: '/reminders', color: 'from-orange-500 to-yellow-400' },
];

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [dashData, setDashData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    dashboardAPI.getDashboard(user.id)
      .then(res => setDashData(res.data))
      .catch(() => setDashData(null))
      .finally(() => setLoading(false));
  }, [user]);

  const riskStatus = dashData?.risk_status;
  const followUp = dashData?.follow_up_status || {};
  const reminderStatus = dashData?.reminder_status || {};
  const upcomingApts = dashData?.upcoming_appointments || [];
  const recentAssessments = dashData?.recent_assessments || [];
  const progress = dashData?.screening_progress || {};

  const fuData = [
    { name: 'Completed', value: followUp.completed || 67, color: '#10B981' },
    { name: 'Pending',   value: 100 - (followUp.rate || 67), color: '#F59E0B' },
  ];

  const riskBadge = riskStatus?.risk_level === 'High' ? 'red' : riskStatus?.risk_level === 'Medium' ? 'yellow' : 'emerald';

  if (!user) {
    return (
      <PageWrapper className="max-w-lg text-center">
        <Shield size={48} className="mx-auto mb-4 text-teal-600" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Sign In to View Dashboard</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Your personalized health dashboard is waiting for you.</p>
        <Link to="/" className="btn-primary">Go to Home</Link>
      </PageWrapper>
    );
  }

  if (loading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center py-32">
          <Loader2 size={40} className="animate-spin text-teal-600" />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white">
              {t('dashboard.welcome')}, <span className="gradient-text">{user.full_name.split(' ')[0]}</span> 👋
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Your breast health dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            {riskStatus && (
              <Badge variant={riskBadge as any}>
                <Shield size={12} /> {riskStatus.risk_level} Risk
              </Badge>
            )}
            <Link to="/risk" className="btn-primary flex items-center gap-2 text-sm px-4 py-2">
              <Activity size={16} /> New Assessment
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: <Shield size={22} />, value: riskStatus ? riskStatus.risk_score?.toFixed(0) : '–', label: 'Risk Score', sub: riskStatus?.risk_level || 'Not Assessed', color: 'from-emerald-500 to-teal-400', badge: riskBadge },
          { icon: <Calendar size={22} />, value: String(upcomingApts.length), label: 'Upcoming Appointments', sub: upcomingApts[0]?.appointment_date || 'None', color: 'from-blue-500 to-teal-400', badge: 'navy' },
          { icon: <Bell size={22} />, value: String(reminderStatus.total || 0), label: 'Reminders Sent', sub: `${reminderStatus.email_sent || 0} via Email`, color: 'from-violet-500 to-blue-400', badge: 'navy' },
          { icon: <TrendingUp size={22} />, value: `${followUp.rate || 0}%`, label: 'Follow-Up Rate', sub: `${followUp.completed || 0} completed`, color: 'from-teal-600 to-emerald-400', badge: 'teal' },
        ].map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${m.color} opacity-10 rounded-bl-3xl`} />
              <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${m.color} flex items-center justify-center text-white mb-3 shadow-md`}>{m.icon}</div>
              <p className="text-3xl font-black text-slate-800 dark:text-white">{m.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{m.label}</p>
              <Badge variant={m.badge as any} className="mt-2 text-xs">{m.sub}</Badge>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <motion.div className="lg:col-span-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <Card>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-slate-800 dark:text-white">Risk Distribution Trends</h3>
              <Badge variant="teal">6 months</Badge>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={riskTrend}>
                  <defs>
                    {[['low','#10B981'],['med','#F59E0B'],['high','#EF4444']].map(([id, c]) => (
                      <linearGradient key={id} id={`${id}G`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={c} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={c} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }} />
                  <Legend />
                  <Area type="monotone" dataKey="low"    name="Low"    stroke="#10B981" fill="url(#lowG)"  strokeWidth={2} />
                  <Area type="monotone" dataKey="medium" name="Medium" stroke="#F59E0B" fill="url(#medG)"  strokeWidth={2} />
                  <Area type="monotone" dataKey="high"   name="High"   stroke="#EF4444" fill="url(#highG)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <Card className="h-full">
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">Follow-Up Completion</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={fuData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {fuData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {fuData.map(d => (
                <div key={d.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: d.color }} />
                    <span className="text-slate-600 dark:text-slate-400">{d.name}</span>
                  </div>
                  <span className="font-semibold text-slate-800 dark:text-white">{d.value}%</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Weekly Chart + Recent Assessments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <motion.div className="lg:col-span-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          <Card>
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">Weekly Appointments Overview</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyApt}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }} />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[4,4,0,0]} />
                  <Bar dataKey="upcoming"  name="Upcoming"  fill="#0F766E" radius={[4,4,0,0]} />
                  <Bar dataKey="missed"    name="Missed"    fill="#EF4444" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          <Card className="h-full">
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">Recent Assessments</h3>
            {recentAssessments.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <Activity size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No assessments yet</p>
                <Link to="/risk" className="text-teal-600 text-sm mt-2 block hover:underline">Take your first →</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAssessments.map((a: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">{a.risk_level} Risk</p>
                      <p className="text-xs text-slate-400">{new Date(a.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <span className="text-2xl font-black" style={{ color: a.risk_level === 'High' ? '#EF4444' : a.risk_level === 'Medium' ? '#F59E0B' : '#10B981' }}>
                      {a.risk_score?.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link to="/risk" className="block mt-4 text-center text-sm text-teal-600 dark:text-teal-400 font-medium hover:text-teal-700 transition-colors">
              New Assessment →
            </Link>
          </Card>
        </motion.div>
      </div>

      {/* Screening Progress + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Card>
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp size={18} className="text-teal-600" />
              <h3 className="font-bold text-slate-800 dark:text-white">{t('dashboard.progress')}</h3>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Self-Examinations', done: progress.self_exams?.done ?? 0, total: progress.self_exams?.total ?? 12, color: 'bg-teal-500' },
                { label: 'Clinical Exams',    done: progress.clinical_exams?.done ?? 0, total: progress.clinical_exams?.total ?? 3,  color: 'bg-blue-500' },
                { label: 'Mammograms',        done: progress.mammograms?.done ?? 0, total: progress.mammograms?.total ?? 2,    color: 'bg-violet-500' },
                { label: 'Follow-Up Visits',  done: progress.follow_ups?.done ?? followUp.completed ?? 0, total: progress.follow_ups?.total ?? followUp.total ?? 4, color: 'bg-emerald-500' },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{item.done}/{item.total}</span>
                  </div>
                  <ProgressBar value={item.done} max={item.total} color={item.color} animated />
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
          <Card>
            <h3 className="font-bold text-slate-800 dark:text-white mb-5">{t('dashboard.quick_actions')}</h3>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {quickActions.map((action, i) => (
                <Link key={i} to={action.path}>
                  <motion.div whileHover={{ scale: 1.02, y: -2 }}
                    className={`p-4 rounded-2xl bg-gradient-to-br ${action.color} text-white cursor-pointer shadow-md hover:shadow-lg transition-all`}>
                    <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center mb-3">{action.icon}</div>
                    <p className="font-semibold text-sm">{action.label}</p>
                    <div className="flex items-center gap-1 mt-1 text-white/80 text-xs">Open <ArrowRight size={10} /></div>
                  </motion.div>
                </Link>
              ))}
            </div>
            {upcomingApts[0] && (
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">Next Appointment</p>
                    <p className="text-xs text-blue-600/80 dark:text-blue-400/70 mt-0.5">
                      {upcomingApts[0].appointment_type} at {upcomingApts[0].hospital_name} on {upcomingApts[0].appointment_date}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </PageWrapper>
  );
}
