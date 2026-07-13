import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Globe, Sun, Moon, Stethoscope, ChevronDown, LogIn, LogOut, User, Hospital, Mic } from 'lucide-react';
import { languages } from '../../i18n';
import { useAuth } from '../../hooks/useAuth';

interface NavbarProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

// Primary links always visible in desktop nav
const primaryNavItems = [
  { key: 'home', path: '/' },
  { key: 'symptoms', path: '/symptoms' },
  { key: 'detection', path: '/detection' },
  { key: 'videos', path: '/videos' },
  { key: 'risk', path: '/risk' },
  { key: 'appointments', path: '/appointments' },
  { key: 'reminders', path: '/reminders' },
  { key: 'followup', path: '/followup' },
  { key: 'dashboard', path: '/dashboard' },
];

// All items used in mobile menu
const allNavItems = [
  { key: 'home', path: '/' },
  { key: 'symptoms', path: '/symptoms' },
  { key: 'detection', path: '/detection' },
  { key: 'videos', path: '/videos' },
  { key: 'risk', path: '/risk' },
  { key: 'voice', path: '/voice' },
  { key: 'hospitals', path: '/hospitals' },
  { key: 'appointments', path: '/appointments' },
  { key: 'reminders', path: '/reminders' },
  { key: 'followup', path: '/followup' },
  { key: 'dashboard', path: '/dashboard' },
];

export default function Navbar({ darkMode, toggleDarkMode }: NavbarProps) {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const currentLang = languages.find(l => l.code === i18n.language) || languages[0];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-white/20 dark:border-slate-700/20 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-500 flex items-center justify-center shadow-md">
              <Stethoscope size={18} className="text-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-teal-700 dark:text-teal-400">MammoGuide</span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 -mt-1 hidden sm:block">AI-Powered Navigator</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1 overflow-x-auto scrollbar-hide max-w-[560px]">
            {primaryNavItems.map(item => (
              <Link
                key={item.key}
                to={item.path}
                className={`nav-link whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  location.pathname === item.path
                    ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400'
                    : ''
                }`}
              >
                {t(`nav.${item.key}`)}
              </Link>
            ))}
          </div>

          {/* Highlighted quick-access buttons: Find Hospitals + Voice Assistant */}
          <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
            <Link
              to="/hospitals"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                location.pathname === '/hospitals'
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-700 hover:bg-teal-100 dark:hover:bg-teal-900/50'
              }`}
            >
              <Hospital size={13} />
              Find Hospitals
            </Link>
            <Link
              to="/voice"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                location.pathname === '/voice'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-700 hover:bg-violet-100 dark:hover:bg-violet-900/50'
              }`}
            >
              <Mic size={13} />
              Voice AI
            </Link>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                <Globe size={14} />
                <span className="hidden sm:block">{currentLang.nativeName}</span>
                <ChevronDown size={12} className={`transition-transform ${langOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 overflow-hidden z-50"
                  >
                    {languages.map(lang => (
                      <button
                        key={lang.code}
                        onClick={() => { i18n.changeLanguage(lang.code); setLangOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors flex items-center justify-between ${
                          i18n.language === lang.code ? 'text-teal-700 dark:text-teal-400 font-medium bg-teal-50/50 dark:bg-teal-900/20' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span>{lang.nativeName}</span>
                        <span className="text-xs text-slate-400">{lang.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Dark Mode */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors text-slate-600 dark:text-slate-300"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Auth Button */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link to="/dashboard" className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-sm font-medium">
                  <User size={14} /> {user.full_name.split(' ')[0]}
                </Link>
                <button onClick={logout} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 transition-colors">
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button onClick={() => navigate('/signin')} className="hidden sm:flex items-center gap-2 btn-primary text-sm px-4 py-2">
                <LogIn size={15} /> Sign In
              </button>
            )}

            {/* Mobile Menu */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <div className="px-4 py-3 grid grid-cols-2 gap-1">
              {allNavItems.map(item => (
                <Link
                  key={item.key}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    location.pathname === item.path
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t(`nav.${item.key}`)}
                </Link>
              ))}
              {!user && (
                <button onClick={() => { navigate('/signin'); setMobileOpen(false); }}
                  className="col-span-2 mt-2 btn-primary flex items-center justify-center gap-2 text-sm">
                  <LogIn size={15} /> Sign In / Register
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
