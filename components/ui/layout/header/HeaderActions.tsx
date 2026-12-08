'use client';

import React, { useEffect, useState } from 'react';
import { LogOut, LayoutDashboard, Home, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { AppUser } from '@/lib/types';
import { useRouter, usePathname } from 'next/navigation';
import {
    getRoleBadgeText,
    getRoleHomeLabel,
    getRoleHomeRoute,
    isLandingRoute,
} from './HeaderConfig';

interface HeaderActionsProps {
    currentUser: AppUser | null;
    logout: () => void;
    openAuthModal: (mode: 'login' | 'register') => void;
}

export const HeaderActions: React.FC<HeaderActionsProps> = ({
    currentUser,
    logout,
    openAuthModal,
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const onLanding = isLandingRoute(pathname);
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const handlePortalToggle = () => {
        router.push(onLanding ? getRoleHomeRoute(currentUser?.role) : '/home');
    };

    return (
        <div className="hidden sm:flex items-center gap-2.5 min-h-[44px]">
            {/* Light / Dark Mode Toggle */}
            {/*<button
                type="button"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                aria-label="Cambiar tema claro/oscuro"
                title={mounted && resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="min-w-[40px] min-h-[40px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center cursor-pointer"
            >
                {mounted && resolvedTheme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                    <Moon className="w-4 h-4 text-slate-700" />
                )}
            </button>*/}
            {currentUser ? (
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handlePortalToggle}
                        className="px-4 py-5 border border-slate-900 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200"
                    >
                        {onLanding ? (
                            <>
                                <LayoutDashboard className="w-4 h-4 text-[#d9251d]" />
                                <span>{getRoleHomeLabel(currentUser.role)}</span>
                            </>
                        ) : (
                            <>
                                <Home className="w-4 h-4 text-[#d9251d]" />
                                <span>Ver Página Principal</span>
                            </>
                        )}
                    </button>

                    <div className="flex items-center justify-between gap-2.5 px-4 py-2 rounded-lg shadow-sm border bg-[#0e1b29] text-white border-slate-800">
                        <div className="text-right">
                            <div className="text-xs font-bold truncate max-w-[130px] leading-tight text-white">
                                {currentUser.fullName}
                            </div>
                            <span className="text-[10px] uppercase font-bold text-[#d9251d] tracking-wider">
                                {getRoleBadgeText(currentUser.role)}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={logout}
                            title="Cerrar Sesión"
                            className="p-1.5 hover:bg-white/10 rounded text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        className="px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center cursor-pointer shadow-sm bg-slate-100 hover:bg-slate-200 text-[#0e1b29] border border-slate-200"
                    >
                        Registrarse
                    </button>

                    <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className="px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-[#0e1b29] hover:bg-[#1a2c3f] text-white shadow-sm transition-all flex items-center justify-center cursor-pointer border border-slate-800"
                    >
                        Iniciar Sesión
                    </button>
                </div>
            )}
        </div>
    );
};