'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Sun, Moon, LogOut } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useApp } from '@/components/auth/AppContext';
import { HeaderLogo } from './HeaderLogo';
import { HeaderNav } from './HeaderNav';
import { HeaderActions } from './HeaderActions';
import { getRoleHomeLabel, getRoleHomeRoute, isLandingRoute } from './HeaderConfig';
import { getDashboardHubCards } from '@/components/admin/AdminMetrics';

export const IndustrialHeader = () => {
  const {
    currentUser,
    users,
    tickets,
    logout,
    openAuthModal,
    activeView,
    setActiveView,
  } = useApp();

  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isLanding = activeView === 'landing';
  const positionClass = isLanding ? 'fixed top-0 inset-x-0' : 'relative';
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

  return (
    <>
    <header
      className={`${positionClass} w-full z-[100] transition-all duration-300 ${scrolled
        ? 'bg-white/95 dark:bg-[#08111b]/95 backdrop-blur-md shadow-sm py-3 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
        : 'bg-white/90 dark:bg-[#08111b]/90 py-3.5 border-b border-slate-200/70 dark:border-slate-800/70 text-slate-900 dark:text-white'
        }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 min-h-[44px]">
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

        {/* Narrow-viewport / Mobile Controls */}
        <div className="flex xl:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="Cambiar tema"
            className="sm:hidden min-w-[40px] min-h-[40px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Abrir menú de navegación"
            className="min-w-[44px] min-h-[44px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>

      {/* Responsive Narrow-Viewport Slide-Out Drawer (Rendered outside <header> so backdrop-blur never traps fixed positioning) */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 z-[200] flex justify-end">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          />
          <aside className="relative z-10 w-80 max-w-[90vw] max-h-[100dvh] bg-white dark:bg-[#08111b] border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto overflow-x-hidden p-4 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Navegación
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="min-w-[44px] min-h-[44px] p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {currentUser?.role === 'admin' && (
              <div className="flex flex-col gap-2.5">
                {dashboardCards.map((card) => {
                  const Icon = card.icon;
                  const isActive = pathname === card.href;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`min-h-[44px] p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {card.title}
                          </span>
                          <span className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${card.badgeClass}`}>
                            ({card.count})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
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

          {currentUser && currentUser.role !== 'admin' && (
            <Link
              href={getRoleHomeRoute(currentUser.role)}
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center"
            >
              {getRoleHomeLabel(currentUser.role)}
            </Link>
          )}

          {!currentUser ? (
            <div className="grid grid-cols-2 gap-2 pt-1 sm:hidden">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('register');
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                Registrarse
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('login');
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold bg-[#d9251d] text-white"
              >
                Iniciar Sesión
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 sm:hidden">
              <Link
                href={isLandingRoute(pathname) ? getRoleHomeRoute(currentUser.role) : '/home'}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] flex-1 px-3 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center justify-center"
              >
                {isLandingRoute(pathname) ? getRoleHomeLabel(currentUser.role) : 'Página Principal'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </button>
            </div>
          )}
          </aside>
        </div>
      )}
    </>
  );
};