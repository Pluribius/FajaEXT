'use client';

import React from 'react';
import { LogOut, LayoutDashboard, Home } from 'lucide-react';
import { AppUser } from '@/lib/types';
import { useRouter, usePathname } from 'next/navigation';
import { getRoleBadgeText, getRoleHomeLabel, getRoleHomeRoute, isLandingRoute } from './HeaderConfig';
import { UserDropdown } from './UserDropdown';

interface HeaderActionsProps {
    currentUser: AppUser | null;
    logout: () => void;
    openAuthModal: (mode: 'login' | 'register') => void;
    scrolled?: boolean; // <--- ADD THIS
}

export const HeaderActions: React.FC<HeaderActionsProps> = ({
    currentUser,
    logout,
    openAuthModal,
    scrolled = false, // <--- ADD THIS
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
                        className={`px-4 border border-slate-200 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm bg-slate-100 hover:bg-slate-200 text-slate-900 ${scrolled ? 'py-1.5' : 'py-2'
                            }`} // <--- USE SCROLLED TO CHANGE PADDING
                    >
                        {onLanding ? (
                            <>
                                <LayoutDashboard className="w-4 h-4 text-[#d9251d]" />
                                <span>{getRoleHomeLabel(currentUser.role)}</span>
                            </>
                        ) : (
                            <>
                                <Home className="w-4 h-4 text-[#d9251d]" />
                                <span>Página Principal</span>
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
                        className={`px-4 rounded-lg text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-sm bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 ${scrolled ? 'py-1.5' : 'py-2'
                            }`} // <--- USE SCROLLED
                    >
                        Registrarse
                    </button>

                    <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className={`px-4 rounded-lg text-xs font-bold bg-[#0e1b29] hover:bg-[#1a2c3f] text-white shadow-sm transition-all flex items-center justify-center cursor-pointer border border-slate-800 ${scrolled ? 'py-1.5' : 'py-2'
                            }`} // <--- USE SCROLLED
                    >
                        Iniciar Sesión
                    </button>
                </div>
            )}
        </div>
    );
};