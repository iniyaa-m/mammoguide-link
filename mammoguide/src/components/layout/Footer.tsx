import { Link } from 'react-router-dom';
import { Stethoscope, Heart, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-white mt-20">
      <div className="max-w-7xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center">
                <Stethoscope size={20} className="text-white" />
              </div>
              <div>
                <p className="font-bold text-xl">MammoGuide</p>
                <p className="text-xs text-slate-400">AI-Powered Multilingual Breast Cancer Screening Navigator</p>
              </div>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              Empowering women with AI-driven breast cancer screening tools, multilingual support, and personalized health guidance.
            </p>
            <div className="flex items-center gap-1.5 mt-4 text-slate-500 text-xs">
              <Heart size={12} className="text-emerald-500" />
              <span>Built with care for women's health</span>
            </div>
          </div>

          <div>
            <p className="font-semibold text-slate-200 mb-4">Quick Links</p>
            <div className="flex flex-col gap-2">
              {[
                { label: 'Risk Assessment', path: '/risk' },
                { label: 'Symptoms Guide', path: '/symptoms' },
                { label: 'Find Hospitals', path: '/hospitals' },
                { label: 'Screening Videos', path: '/videos' },
                { label: 'Voice Assistant', path: '/voice' },
              ].map(link => (
                <Link key={link.path} to={link.path} className="text-slate-400 hover:text-teal-400 text-sm transition-colors">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="font-semibold text-slate-200 mb-4">Contact</p>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Mail size={14} className="text-teal-500" />
                <span>support@mammoguide.ai</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Phone size={14} className="text-teal-500" />
                <span>1800-XXX-XXXX (Toll Free)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <MapPin size={14} className="text-teal-500" />
                <span>Pan India Coverage</span>
              </div>
            </div>
            <div className="mt-4 p-3 bg-red-900/20 border border-red-800/30 rounded-xl">
              <p className="text-xs text-red-300 font-medium">Medical Disclaimer</p>
              <p className="text-xs text-red-400/80 mt-1">This platform is for informational purposes only. Always consult a qualified healthcare professional.</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-slate-500 text-sm">© 2025 MammoGuide. All rights reserved.</p>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <span className="hover:text-teal-400 cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-teal-400 cursor-pointer transition-colors">Terms of Use</span>
            <span className="hover:text-teal-400 cursor-pointer transition-colors">Accessibility</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
