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
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-[#0e1b29]/80 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden my-8"
          >
            {/* Left Side: Form (Mobile & Desktop) */}
            <div className="w-full md:w-1/2 p-6 sm:p-10 flex flex-col relative">
              <button
                onClick={closeAuthModal}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-[#d9251d] flex items-center justify-center text-white font-black text-xl">F</div>
                  <span className="font-black text-xl tracking-tight text-[#0e1b29]">FAJA<span className="text-[#d9251d]">EXT</span></span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-[#0e1b29] leading-tight mt-4">
                  {authModalTab === 'login' ? 'Bienvenido de vuelta.' : 'Crea tu cuenta.'}
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  {authModalTab === 'login' ? 'Ingresa tus credenciales para acceder a tu portal.' : 'Regístrate para iniciar tu proceso de validación.'}
                </p>
              </div>

              {/* Tabs (Toggle Login/Register) */}
              <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
                <button
                  onClick={() => openAuthModal('login')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authModalTab === 'login' ? 'bg-white text-[#0e1b29] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Iniciar Sesión
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authModalTab === 'register' ? 'bg-white text-[#0e1b29] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Registrarse
                </button>
              </div>

              <div className="flex-1">
                {authModalTab === 'login' ? <LoginForm /> : <RegisterFlow />}
              </div>
            </div>

            {/* Right Side: Decorative Branding (Desktop Only) */}
            <div className="hidden md:flex w-1/2 bg-[#0e1b29] relative overflow-hidden items-center justify-center p-12">
              <div className="absolute inset-0 opacity-10 bg-[url('/images/HAMACA.jpg')] bg-cover bg-center" />
              <div className="relative z-10 text-center">
                <h3 className="text-3xl font-black text-white leading-tight mb-4">
                  Uniendo Esfuerzos por el Bienestar
                </h3>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">
                  Plataforma oficial para la compilación y digitalización de expedientes de ex-trabajadores de la Faja Petrolífera del Orinoco.
                </p>
                <div className="mt-8 flex justify-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#d9251d]" />
                  <div className="w-2 h-2 rounded-full bg-slate-600" />
                  <div className="w-2 h-2 rounded-full bg-slate-600" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};