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
  // Shared overlay classes
  const overlayClasses = "fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200";

  // Shared modal container classes (responsive width, max-height, rounded corners)
  const modalClasses = "bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col border border-slate-200 my-8 animate-in zoom-in-95 duration-200";

  // Shared header classes
  const headerClasses = "flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl";

  return (
    <>
      {isEditingEmail && (
        <div className={overlayClasses} onClick={onCloseEmail}>
          <div className={modalClasses} onClick={(e) => e.stopPropagation()}>
            <div className={headerClasses}>
              <span className="text-sm font-bold text-slate-800">
                Actualizar Correo Electrónico
              </span>
              <button
                type="button"
                onClick={onCloseEmail}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <form onSubmit={onSubmitEmail} className="flex flex-col gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nuevo Correo</label>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder={currentEmail}
                    value={newEmail}
                    onChange={(e) => onNewEmailChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="w-full min-h-[44px] bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmittingEmail ? 'Guardando...' : 'Guardar Nuevo Correo'}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-200 flex flex-col gap-2">
                <p className="text-xs text-slate-500">
                  ¿No recibiste el correo de confirmación?
                </p>
                <button
                  type="button"
                  onClick={onResendEmail}
                  disabled={resendCooldown > 0 || isSubmittingEmail}
                  className="w-full min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs uppercase rounded-xl border border-slate-300 transition-colors disabled:opacity-50"
                >
                  {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar Confirmación'}
                </button>
              </div>

              {emailMsg && (
                <p className={`text-sm mt-2 font-semibold text-center ${emailMsg.success ? 'text-emerald-600' : 'text-red-600'}`}>
                  {emailMsg.text}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {isEditingPassword && (
        <div className={overlayClasses} onClick={onClosePassword}>
          <div className={modalClasses} onClick={(e) => e.stopPropagation()}>
            <div className={headerClasses}>
              <span className="text-sm font-bold text-slate-800">
                Cambiar Contraseña
              </span>
              <button
                type="button"
                onClick={onClosePassword}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <form onSubmit={onSubmitPassword} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nueva Contraseña</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => onNewPasswordChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Confirmar Contraseña</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repite la contraseña"
                    value={confirmPassword}
                    onChange={(e) => onConfirmPasswordChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00439c]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingPassword}
                  className="w-full min-h-[44px] mt-2 bg-[#00439c] hover:bg-[#00337a] text-white font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmittingPassword ? 'Actualizando...' : 'Actualizar Contraseña'}
                </button>
              </form>

              {passwordMsg && (
                <p className={`text-sm mt-2 font-semibold text-center ${passwordMsg.success ? 'text-emerald-600' : 'text-red-600'}`}>
                  {passwordMsg.text}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};