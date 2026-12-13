'use client';

import React, { useState } from 'react';
import { X, Mail, Phone, Lock, Loader2 } from 'lucide-react';
import { AppUser } from '@/lib/types';
import { updateUserEmail, updateUserPassword, updateUserInSupabase, resendConfirmationEmail } from '@/lib/supabase';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser;
  refreshSupabaseUsers: () => Promise<void>;
}

type SettingsTab = 'email' | 'phone' | 'password';

export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  refreshSupabaseUsers,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('email');
  
  // Form State
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  if (!isOpen) return null;

  const resetState = () => {
    setNewEmail('');
    setNewPhone('');
    setNewPassword('');
    setConfirmPassword('');
    setMsg(null);
    setIsSubmitting(false);
    setResendCooldown(0);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    setMsg(null);
  };

  // --- Handlers ---
  const onSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || newEmail === currentUser.email) return;
    
    setIsSubmitting(true);
    setMsg(null);
    const res = await updateUserEmail(newEmail, currentUser.id);
    setMsg({ success: res.success, text: res.message || res.error || '' });
    if (res.success) {
      setNewEmail('');
      await refreshSupabaseUsers();
    }
    setIsSubmitting(false);
  };

  const handleResendEmail = async () => {
    setResendCooldown(60);
    setMsg(null);
    const res = await resendConfirmationEmail(currentUser.email);
    setMsg({ success: res.success, text: res.message || res.error || '' });
    
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const onSubmitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhone || newPhone === currentUser.phone) return;

    setIsSubmitting(true);
    setMsg(null);
    const res = await updateUserInSupabase(currentUser.id, { phone: newPhone });
    
    if (res.success) {
      setMsg({ success: true, text: 'Teléfono actualizado correctamente.' });
      setNewPhone('');
      await refreshSupabaseUsers();
    } else {
      setMsg({ success: false, text: res.error || 'Error al actualizar teléfono.' });
    }
    setIsSubmitting(false);
  };

  const onSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMsg({ success: false, text: 'Las contraseñas no coinciden.' });
      return;
    }
    if (newPassword.length < 6) {
      setMsg({ success: false, text: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    setIsSubmitting(true);
    setMsg(null);
    const res = await updateUserPassword(newPassword);
    setMsg({ success: res.success, text: res.message || res.error || '' });
    if (res.success) {
      setNewPassword('');
      setConfirmPassword('');
    }
    setIsSubmitting(false);
  };

  // Shared input classes
  const inputCls = "w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00439c]";
  const labelCls = "block text-xs font-bold text-slate-500 uppercase mb-1";
  const btnCls = "w-full min-h-[44px] mt-2 bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2";

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200" onClick={handleClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col border border-slate-200 my-8 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
          <span className="text-sm font-bold text-slate-800">Ajustes de Cuenta</span>
          <button onClick={handleClose} className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-2 bg-slate-50 border-b border-slate-200">
          {[
            { id: 'email', label: 'Correo', icon: Mail },
            { id: 'phone', label: 'Teléfono', icon: Phone },
            { id: 'password', label: 'Contraseña', icon: Lock },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as SettingsTab)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-colors ${
                activeTab === tab.id ? 'bg-white text-[#00439c] shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'email' && (
            <form onSubmit={onSubmitEmail} className="flex flex-col gap-4">
              <div>
                <label className={labelCls}>Correo Actual</label>
                <p className="text-sm font-bold text-slate-800 mb-3 px-1">{currentUser.email}</p>
                <label className={labelCls}>Nuevo Correo</label>
                <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="ejemplo@correo.com" className={inputCls} required />
              </div>
              <button type="submit" disabled={isSubmitting || !newEmail} className={btnCls}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {isSubmitting ? 'Guardando...' : 'Guardar Nuevo Correo'}
              </button>
              <div className="pt-4 border-t border-slate-200 mt-2 flex flex-col gap-2">
                <button type="button" onClick={handleResendEmail} disabled={resendCooldown > 0 || isSubmitting} className="w-full min-h-[40px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase rounded-xl border border-slate-300 transition-colors disabled:opacity-50">
                  {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar Correo de Confirmación'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'phone' && (
            <form onSubmit={onSubmitPhone} className="flex flex-col gap-4">
              <div>
                <label className={labelCls}>Teléfono Actual</label>
                <p className="text-sm font-bold text-slate-800 mb-3 px-1">{currentUser.phone || 'No registrado'}</p>
                <label className={labelCls}>Nuevo Teléfono</label>
                <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="Ej. +58 414-1234567" className={inputCls} required />
              </div>
              <button type="submit" disabled={isSubmitting || !newPhone} className={btnCls}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {isSubmitting ? 'Guardando...' : 'Guardar Nuevo Teléfono'}
              </button>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={onSubmitPassword} className="flex flex-col gap-4">
              <div>
                <label className={labelCls}>Nueva Contraseña</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Mínimo 6 caracteres" className={inputCls} required />
              </div>
              <div>
                <label className={labelCls}>Confirmar Contraseña</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repite la contraseña" className={inputCls} required />
              </div>
              <button type="submit" disabled={isSubmitting || !newPassword || !confirmPassword} className={btnCls}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {isSubmitting ? 'Actualizando...' : 'Actualizar Contraseña'}
              </button>
            </form>
          )}

          {/* Feedback Message */}
          {msg && (
            <p className={`text-sm mt-4 font-semibold text-center p-2 rounded-lg ${msg.success ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'}`}>
              {msg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};