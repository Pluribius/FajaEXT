'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/components/auth/AppContext';
import { HeaderLogo } from './HeaderLogo';
import { HeaderNav } from './HeaderNav';
import { HeaderActions } from './HeaderActions';

export const IndustrialHeader = () => {
  const {
    currentUser,
    logout,
    openAuthModal,
    activeView,
    setActiveView,
  } = useApp();

  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 w-full z-[100] transition-all duration-300 ${scrolled
            ? 'bg-white/90 backdrop-blur-xl shadow-sm border-b border-slate-200/80 h-[60px]'
            : 'bg-white border-b border-slate-200/50 h-[72px]'
          }`}
      >
        <div className="max-w-[1440px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <HeaderLogo scrolled={scrolled} setActiveView={setActiveView} />

          <HeaderNav
            scrolled={scrolled}
            currentUser={currentUser}
            activeView={activeView}
          />

          <HeaderActions
            currentUser={currentUser}
            logout={logout}
            openAuthModal={openAuthModal}
          />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="xl:hidden min-w-[40px] min-h-[40px] p-2 rounded-lg text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 z-[200] flex justify-end">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
          />
          <aside className="relative z-10 w-80 max-w-[90vw] h-full bg-white shadow-2xl overflow-y-auto p-5 animate-in slide-in-from-right duration-300">
            {/* Mobile Menu Content here ... */}
          </aside>
        </div>
      )}
    </>
  );
};