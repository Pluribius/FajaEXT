'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { HeaderLogo } from './HeaderLogo';
import { HeaderNav } from './HeaderNav';
import { HeaderActions } from './HeaderActions';
import { getRoleHomeLabel, getRoleHomeRoute, isLandingRoute } from './HeaderConfig';
import { getDashboardHubCards } from '@/components/admin/AdminMetrics';
import { AccountSettingsModal } from './AccountSettingsModal'; // <-- Global Import

export const IndustrialHeader = () => {
  const {
    currentUser,
    users,
    tickets,
    logout,
    openAuthModal,
    activeView,
    setActiveView,
    // NEW: Pull global modal state from context
    isAccountSettingsOpen,
    closeAccountSettings,
    refreshSupabaseUsers,
  } = useApp();

  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Determine if we are on a landing page to control scroll behavior
  const isLanding = isLandingRoute(pathname, activeView);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    // Only add the scroll listener if we are on the landing page
    if (!isLanding) {
      setScrolled(false); // Ensure it's full height on portal pages
      return;
    }

    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Initialize state on mount based on current scroll position
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLanding]);

  const pendingTickets = tickets.filter((t) => t.status !== 'Resuelto').length;
  const viewerAllowedUsers = users.filter((u) => u.visibleToViewers).length;
  const dashboardCards = currentUser?.role === 'admin'
    ? getDashboardHubCards({
      totalUsers: users.length,
      viewerAllowedUsers,
      pendingTickets,
      newsCount: 0,
    })
    : [];

  // Dynamic classes based on route and scroll state
  const headerHeightClass = isLanding
    ? scrolled ? 'h-[60px]' : 'h-[72px]'
    : 'h-[72px]'; // Fixed height for portals

  const headerBgClass = isLanding
    ? scrolled ? 'bg-white/90 backdrop-blur-xl shadow-sm border-b border-slate-200/80' : 'bg-white border-b border-slate-200/50'
    : 'bg-white border-b border-slate-200 shadow-sm'; // Solid white for portals

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 w-full z-[100] transition-all duration-300 ${headerHeightClass} ${headerBgClass}`}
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
            scrolled={scrolled}
          />

          {/* Mobile Menu Toggle Button */}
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
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <span className="text-sm font-black uppercase text-slate-900">Menú</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Admin Mobile Links */}
            {currentUser?.role === 'admin' && (
              <div className="flex flex-col gap-2 mb-6">
                {dashboardCards.map((card) => {
                  const Icon = card.icon;
                  const isActive = pathname === card.href;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${isActive
                        ? 'bg-slate-50 border-[#d9251d]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <div className="min-w-0 text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {card.title}
                          </span>
                          <span className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${card.badgeClass}`}>
                            ({card.count})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {card.subtitle}
                        </p>
                      </div>
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconWrapClass}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Standard User Mobile Links */}
            {currentUser && currentUser.role !== 'admin' && (
              <Link
                href={getRoleHomeRoute(currentUser.role)}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold bg-slate-100 text-slate-900 flex items-center mb-4"
              >
                {getRoleHomeLabel(currentUser.role)}
              </Link>
            )}

            {/* Mobile Auth Buttons */}
            {!currentUser ? (
              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); openAuthModal('register'); }}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold bg-slate-100 text-slate-900"
                >
                  Registrarse
                </button>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); openAuthModal('login'); }}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold bg-[#0e1b29] text-white"
                >
                  Iniciar Sesión
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-200 mt-4">
                <Link
                  href={isLandingRoute(pathname) ? getRoleHomeRoute(currentUser.role) : '/home'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] flex-1 px-3 py-2 rounded-lg text-sm font-bold bg-slate-100 text-slate-900 flex items-center justify-center"
                >
                  {isLandingRoute(pathname) ? getRoleHomeLabel(currentUser.role) : 'Página Principal'}
                </Link>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); logout(); }}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold bg-red-50 text-red-700 flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Salir</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* GLOBAL RENDER: Only mounts once across the whole app */}
      {currentUser && (
        <AccountSettingsModal
          isOpen={isAccountSettingsOpen}
          onClose={closeAccountSettings}
          currentUser={currentUser}
          refreshSupabaseUsers={refreshSupabaseUsers}
        />
      )}
    </>
  );
};