import React from 'react';
import { Phone, Mail, Clock, Hash, CheckCircle2, FolderOpen } from 'lucide-react';
import { AppUser, getUserUID } from '@/lib/types';

interface PortalHeroProps {
    currentUser: AppUser;
    step2Complete: boolean;
    step3Complete: boolean;
    step4Complete: boolean;
    batchInfo: { name: string; status: string } | null;
    onEditPassword: () => void;
    onEditEmail: () => void;
    onEditPhone: () => void;
}

export const PortalHero: React.FC<PortalHeroProps> = ({
    currentUser,
    step2Complete,
    step3Complete,
    step4Complete,
    batchInfo,
    onEditPassword,
    onEditEmail,
    onEditPhone
}) => {
    // Determine Status Text and Color
    let statusText = 'En Validación';
    let statusColor = 'text-slate-300';
    let badgeBg = 'bg-[#d9251d]';
    let badgeIcon = <Clock className="w-3.5 h-3.5" />;

    if (step4Complete && batchInfo) {
        statusText = `Lote: ${batchInfo.name} (${batchInfo.status === 'open' ? 'Abierto' : 'Cerrado'})`;
        statusColor = 'text-emerald-400';
        badgeBg = 'bg-emerald-500';
        badgeIcon = <CheckCircle2 className="w-3.5 h-3.5" />;
    } else if (step3Complete) {
        statusText = 'Pago Validado';
        statusColor = 'text-blue-400';
        badgeIcon = <CheckCircle2 className="w-3.5 h-3.5" />;
    } else if (step2Complete) {
        statusText = 'Validado - Esperando Pago';
        statusColor = 'text-amber-400';
        badgeIcon = <CheckCircle2 className="w-3.5 h-3.5" />;
    }

    return (
        <div className="relative w-full h-[400px] overflow-hidden">
            <img src="/images/HAMACA.jpg" alt="Hero" className="absolute inset-0 w-full h-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e1b29] via-[#0e1b29]/60 to-black/30"></div>

            <header className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#d9251d] flex items-center justify-center text-white font-black text-xl">F</div>
                    <span className="font-black text-xl tracking-tight text-white">FAJA<span className="text-[#d9251d]">EXT</span></span>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center text-xs font-bold border border-white/20">RT</div>
            </header>

            <div className="relative z-10 max-w-[1200px] mx-auto px-6 pt-16 flex justify-between items-end">
                <div>
                    <div className="text-xs font-bold text-white/60 uppercase mb-2">Mi Portal / Expediente</div>
                    <h1 className="text-5xl font-black text-white mb-2 drop-shadow-md">{currentUser.fullName}.</h1>
                    <p className={`text-2xl font-bold drop-shadow-sm ${statusColor}`}>
                        Estado actual: {statusText}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-6">
                        {/* Main Badge */}
                        <span className={`flex items-center gap-1.5 px-3 py-1.5 ${badgeBg} text-white rounded-full text-xs font-bold shadow-lg transition-colors`}>
                            {badgeIcon}
                            {step4Complete && batchInfo ? `Lote ${batchInfo.status === 'open' ? 'Activo' : 'Finalizado'}` : (step2Complete ? 'Aprobado' : 'En Validación')}
                        </span>

                        <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 text-white rounded-full text-xs font-semibold border border-white/20">
                            UID: {getUserUID(currentUser)}
                        </span>

                        <button onClick={onEditEmail} className="flex items-center gap-1.5 text-sm text-white/90 hover:text-white transition-colors group">
                            <Mail className="w-4 h-4 text-white/60 group-hover:text-white" /> {currentUser.email}
                        </button>

                        <button onClick={onEditPhone} className="flex items-center gap-1.5 text-sm text-white/90 hover:text-white transition-colors group">
                            <Phone className="w-4 h-4 text-white/60 group-hover:text-white" /> {currentUser.phone}
                        </button>
                    </div>
                </div>

                <div className="hidden md:flex items-center gap-2 mb-2">
                    <button onClick={onEditPassword} className="px-4 py-2 rounded-lg border border-white/20 text-white text-sm font-bold hover:bg-white/10 transition-colors">
                        Cambiar Contraseña
                    </button>
                </div>
            </div>

            <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#0e1b29] to-transparent z-10 pointer-events-none"></div>
        </div>
    );
};