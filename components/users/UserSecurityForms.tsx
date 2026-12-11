'use client';

import React from 'react';
import { X } from 'lucide-react';

interface UserSecurityFormsProps {
  currentEmail: string;
  isEditingEmail: boolean;
  onCloseEmail: () => void;
  newEmail: string;
  onNewEmailChange: (val: string) => void;
  onSubmitEmail: (e: React.FormEvent) => void;
  onResendEmail: () => void;
  isSubmittingEmail: boolean;
  resendCooldown: number;
  emailMsg: { success: boolean; text: string } | null;

  isEditingPassword: boolean;
  onClosePassword: () => void;
  newPassword: string;
  onNewPasswordChange: (val: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (val: string) => void;
  onSubmitPassword: (e: React.FormEvent) => void;
  isSubmittingPassword: boolean;
  passwordMsg: { success: boolean; text: string } | null;
}

export const UserSecurityForms: React.FC<UserSecurityFormsProps> = ({
  currentEmail,
  isEditingEmail,
  onCloseEmail,
  newEmail,
  onNewEmailChange,
  onSubmitEmail,
  onResendEmail,
  isSubmittingEmail,
  resendCooldown,
  emailMsg,
  isEditingPassword,
  onClosePassword,
  newPassword,
  onNewPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  onSubmitPassword,
  isSubmittingPassword,
  passwordMsg,
}) => {
  return (
    <>
      {isEditingEmail && (
        <div className="bg-white border border-[#00439c]/40 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00439c]">
              Actualizar Dirección de Correo Electrónico
            </span>
            <button
              type="button"
              onClick={onCloseEmail}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#3a4c60] hover:text-[#0c141d] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={onSubmitEmail} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="email"
              placeholder={currentEmail}
              value={newEmail}
              onChange={(e) => onNewEmailChange(e.target.value)}
              className="flex-1 min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d] focus:outline-none focus:ring-2 focus:ring-[#00439c] font-mono"
              required
            />
            <button
              type="submit"
              disabled={isSubmittingEmail}
              className="min-h-[40px] px-4 py-2 bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {isSubmittingEmail ? 'Guardando...' : 'Guardar Nuevo Correo'}
            </button>
            <button
              type="button"
              onClick={onResendEmail}
              disabled={resendCooldown > 0 || isSubmittingEmail}
              className="min-h-[40px] px-3 py-2 font-bold text-xs rounded-lg transition-colors whitespace-nowrap bg-slate-100 hover:bg-slate-200 text-[#0c141d] border border-slate-200 cursor-pointer disabled:opacity-50"
            >
              {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar Confirmación'}
            </button>
          </form>
          {emailMsg && (
            <p className={`text-xs mt-2 font-semibold ${emailMsg.success ? 'text-emerald-700' : 'text-[#e60000]'}`}>
              {emailMsg.text}
            </p>
          )}
        </div>
      )}

      {isEditingPassword && (
        <div className="bg-white border border-[#00439c]/40 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00439c]">
              Cambiar Contraseña de Acceso
            </span>
            <button
              type="button"
              onClick={onClosePassword}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#3a4c60] hover:text-[#0c141d] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={onSubmitPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="password"
              placeholder="Nueva contraseña (mín. 6)"
              value={newPassword}
              onChange={(e) => onNewPasswordChange(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d]"
              required
            />
            <input
              type="password"
              placeholder="Confirmar contraseña"
              value={confirmPassword}
              onChange={(e) => onConfirmPasswordChange(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d]"
              required
            />
            <button
              type="submit"
              disabled={isSubmittingPassword}
              className="min-h-[40px] px-4 py-2 bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmittingPassword ? 'Actualizando...' : 'Actualizar Contraseña'}
            </button>
          </form>
          {passwordMsg && (
            <p className={`text-xs mt-2 font-semibold ${passwordMsg.success ? 'text-emerald-700' : 'text-[#e60000]'}`}>
              {passwordMsg.text}
            </p>
          )}
        </div>
      )}
    </>
  );
};
