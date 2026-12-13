'use client';

import React, { useState, useRef, useEffect } from 'react';
import { LogOut, User, Settings, ChevronDown } from 'lucide-react';
import { AppUser } from '@/lib/types';
import { getRoleBadgeText } from './HeaderConfig';
import Link from 'next/link';
import { useApp } from '@/components/auth/AppContext';

interface UserDropdownProps {
    currentUser: AppUser;
    logout: () => void;
}

export const UserDropdown: React.FC<UserDropdownProps> = ({ currentUser, logout }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Pull the global trigger from context
    const { openAccountSettings } = useApp();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const initials = currentUser.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2.5 p-1.5 pr-2 rounded-full border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            >
                <div className="w-8 h-8 rounded-full bg-[#0e1b29] flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {initials}
                </div>
                <div className="hidden lg:flex flex-col items-start mr-1">
                    <span className="text-[13px] font-bold text-slate-900 leading-tight truncate max-w-[120px]">
                        {currentUser.fullName}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-[#d9251d] tracking-wider">
                        {getRoleBadgeText(currentUser.role)}
                    </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-[150] animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900 truncate">{currentUser.fullName}</p>
                        <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                    </div>

                    <div className="p-1">
                        <Link href="/user" className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                            <User className="w-4 h-4 text-slate-400" />
                            Mi Expediente
                        </Link>

                        <button
                            type="button"
                            onClick={() => {
                                setIsOpen(false);
                                openAccountSettings(); // <-- Triggers global modal
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left"
                        >
                            <Settings className="w-4 h-4 text-slate-400" />
                            Ajustes de Cuenta
                        </button>
                    </div>

                    <div className="p-1 border-t border-slate-100 mt-1">
                        <button
                            onClick={logout}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left font-semibold"
                        >
                            <LogOut className="w-4 h-4" />
                            Cerrar Sesión
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};