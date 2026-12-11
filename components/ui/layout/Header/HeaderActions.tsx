'use client';

import React from 'react';
import { LayoutDashboard, Home } from 'lucide-react';
import { AppUser } from '@/lib/types';
import { useRouter, usePathname } from 'next/navigation';
import { getRoleHomeLabel, getRoleHomeRoute, isLandingRoute } from './HeaderConfig';
import { UserDropdown } from './UserDropdown';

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

    const handlePortalToggle = () => {
        router.push(onLanding ? getRoleHomeRoute(currentUser?.role) : '/home');
    };

    return (
        <div className="hidden sm:flex items-center gap-2.5">
            {currentUser ? (
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handlePortalToggle}
                        className="h-10 px-4 border border-slate-200 rounded-lg text-[13px] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900"
                    >
                        {onLanding ? (
                            <>
                                <LayoutDashboard className="w-4 h-4 text-[#d9251d]" />
                                <span className="hidden md:inline">{getRoleHomeLabel(currentUser.role)}</span>
                            </>
                        ) : (
                            <>
                                <Home className="w-4 h-4 text-[#d9251d]" />
                                <span className="hidden md:inline">Página Principal</span>
                            </>
                        )}
                    </button>

                    <UserDropdown currentUser={currentUser} logout={logout} />
                </div>
            ) : (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        className="h-10 px-4 rounded-lg text-[13px] font-bold transition-all flex items-center justify-center cursor-pointer text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                    >
                        Registrarse
                    </button>

                    <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className="h-10 px-4 rounded-lg text-[13px] font-bold bg-[#0e1b29] hover:bg-[#1a2c3f] text-white shadow-sm transition-all flex items-center justify-center cursor-pointer"
                    >
                        Iniciar Sesión
                    </button>
                </div>
            )}
        </div>
    );
};