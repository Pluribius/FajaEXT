'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useApp } from '@/components/auth/AppContext';
import { LoginForm } from './LoginForm';
import { RegisterFlow } from './register/RegisterFlow';

export const AuthModal = () => {
  const { isAuthModalOpen, authModalTab, closeAuthModal, openAuthModal } = useApp();

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col border border-slate-200 overflow-hidden my-4"
          >
            <div className="bg-[#0e1b29] text-white p-6 relative border-b-4 border-[#d9251d]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2.5 h-2.5 bg-[#d9251d] rounded-sm" />
                    <span className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                      PetroLink • Portal Corporativo
                    </span>
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-white">
                    {authModalTab === 'login' ? 'Iniciar Sesión' : 'Registro de Cliente'}
                  </h2>
                </div>
                <button onClick={closeAuthModal} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex mt-6 bg-slate-900/60 p-1 rounded-lg border border-slate-700/60">
                <button onClick={() => openAuthModal('login')} className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${authModalTab === 'login' ? 'bg-[#d9251d] text-white shadow-md' : 'text-slate-300 hover:text-white'}`}>
                  Acceso al Sistema
                </button>
                <button onClick={() => openAuthModal('register')} className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${authModalTab === 'register' ? 'bg-[#d9251d] text-white shadow-md' : 'text-slate-300 hover:text-white'}`}>
                  Registro de Nuevo Usuario
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 flex-1 overflow-y-auto">
              {authModalTab === 'login' ? <LoginForm /> : <RegisterFlow />}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};