import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView = 'landing' | 'journey' | 'quiz' | 'leaderboard' | 'certificate' | 'teacher';

interface NavbarProps {
  currentView: AppView;
  hasActiveStudent: boolean;
  canViewCertificate: boolean;
  onNavigate: (view: AppView) => void;
}

export function Navbar({
  currentView,
  hasActiveStudent,
  canViewCertificate,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string; enabled: boolean }[] = [
    { id: 'landing', label: 'الرئيسية', enabled: true },
    { id: 'journey', label: 'المراحل', enabled: hasActiveStudent || currentView === 'journey' },
    { id: 'leaderboard', label: 'لوحة الصدارة', enabled: true },
    { id: 'certificate', label: 'الشهادة', enabled: canViewCertificate },
  ];

  const handleNav = (id: AppView) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="text-lg font-extrabold tracking-tight text-[#0F5C52] whitespace-nowrap shrink-0 cursor-pointer"
        >
          رحلة المهارات الرقمية
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="التنقل الرئيسي">
          {navItems
            .filter((item) => item.enabled)
            .map((item) => {
              const isActive =
                currentView === item.id ||
                (item.id === 'journey' && currentView === 'quiz');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0F5C52] font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#0F5C52]" />
                  )}
                </button>
              );
            })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('teacher')}
            className={`hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              currentView === 'teacher'
                ? 'bg-[#0A423B] text-white'
                : 'bg-[#0F5C52] text-white hover:bg-[#0A423B]'
            }`}
          >
            بوابة المعلمة
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems
            .filter((item) => item.enabled)
            .map((item) => {
              const isActive =
                currentView === item.id ||
                (item.id === 'journey' && currentView === 'quiz');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`block w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF6F5] text-[#0F5C52] font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          <button
            type="button"
            onClick={() => handleNav('teacher')}
            className="block w-full text-right px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#0F5C52] text-white hover:bg-[#0A423B] mt-2 cursor-pointer"
          >
            بوابة المعلمة
          </button>
        </div>
      )}
    </header>
  );
}
