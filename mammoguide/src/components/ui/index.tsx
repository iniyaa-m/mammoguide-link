import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glass?: boolean;
  onClick?: () => void;
}

export function Card({ children, className, hover, glass, onClick }: CardProps) {
  return (
    <motion.div
      whileHover={hover ? { y: -4, boxShadow: '0 20px 40px rgba(0,0,0,0.12)' } : undefined}
      onClick={onClick}
      className={cn(
        'rounded-2xl p-6 transition-all duration-300',
        glass ? 'glass-card' : 'bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700',
        hover && 'cursor-pointer',
        className
      )}
    >
      {children}
    </motion.div>
  );
}

interface BadgeProps {
  children: ReactNode;
  variant?: 'teal' | 'emerald' | 'navy' | 'red' | 'yellow' | 'slate';
  className?: string;
}

export function Badge({ children, variant = 'teal', className }: BadgeProps) {
  const variants = {
    teal: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    navy: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold', variants[variant], className)}>
      {children}
    </span>
  );
}

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  color?: string;
  animated?: boolean;
}

export function ProgressBar({ value, max = 100, className, color = 'bg-teal-600', animated }: ProgressBarProps) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className={cn('w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden', className)}>
      <motion.div
        initial={animated ? { width: 0 } : { width: `${pct}%` }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 1, ease: 'easeOut' }}
        className={cn('h-full rounded-full', color)}
      />
    </div>
  );
}

interface StatCardProps {
  icon: ReactNode;
  value: string;
  label: string;
  color?: string;
}

export function StatCard({ icon, value, label, color = 'text-teal-600' }: StatCardProps) {
  return (
    <Card className="text-center">
      <div className={cn('mx-auto mb-3 w-12 h-12 rounded-2xl flex items-center justify-center bg-teal-50 dark:bg-teal-900/20', color)}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-white">{value}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{label}</p>
    </Card>
  );
}

export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-10 text-center"
    >
      <h1 className="section-title mb-3">{title}</h1>
      {subtitle && <p className="text-slate-500 dark:text-slate-400 text-lg max-w-2xl mx-auto">{subtitle}</p>}
    </motion.div>
  );
}

export function PageWrapper({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={cn('max-w-7xl mx-auto px-4 sm:px-6 py-12', className)}
    >
      {children}
    </motion.div>
  );
}
