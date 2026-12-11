'use client';

import React, { useState } from 'react';
import { MessageSquare, X, CheckCircle2 } from 'lucide-react';
import { SupportTicket } from '@/lib/types';

interface NewTicketModalProps {
    onClose: () => void;
    onSubmit: (data: { subject: string; category: SupportTicket['category']; priority: SupportTicket['priority']; message: string }) => void;
}

export const NewTicketModal: React.FC<NewTicketModalProps> = ({ onClose, onSubmit }) => {
    const [subject, setSubject] = useState('');
    const [category, setCategory] = useState<SupportTicket['category']>('Técnico');
    const [priority, setPriority] = useState<SupportTicket['priority']>('Media');
    const [message, setMessage] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!subject.trim() || !message.trim()) return;

        onSubmit({ subject: subject.trim(), category, priority, message: message.trim() });
        setSuccess(true);
        setTimeout(() => onClose(), 1500);
    };

    return (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
                <div className="bg-[#0b1826] p-4 flex items-center justify-between border-b border-[#192a3d]">
                    <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-[#e60000]" />
                        <h3 className="text-sm font-bold text-white">Crear Ticket de Soporte</h3>
                    </div>
                    <button onClick={onClose} className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 space-y-3">
                    {success && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Ticket registrado exitosamente.</span>
                        </div>
                    )}

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-[#3a4c60]">Asunto del Ticket</label>
                        <input
                            type="text"
                            required
                            placeholder="Ej: Corrección en número de cédula"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d] focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-[#3a4c60]">Categoría</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
                                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d] focus:outline-none"
                            >
                                <option value="Técnico">Soporte Técnico</option>
                                <option value="Documentación">Documentación</option>
                                <option value="Operaciones">Operaciones</option>
                                <option value="Facturación">Facturación</option>
                                <option value="Otro">Otro Asunto</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-[#3a4c60]">Prioridad</label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value as SupportTicket['priority'])}
                                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d] focus:outline-none"
                            >
                                <option value="Baja">Baja</option>
                                <option value="Media">Media</option>
                                <option value="Alta">Alta</option>
                                <option value="Urgente">Urgente</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider mb-1 text-[#3a4c60]">Descripción Detallada</label>
                        <textarea
                            rows={4}
                            required
                            placeholder="Explica detalladamente tu solicitud..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-xs text-[#0c141d] focus:outline-none resize-none"
                        />
                    </div>

                    <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                        <button type="button" onClick={onClose} className="min-h-[40px] px-3 py-1.5 border border-slate-300 font-bold text-xs uppercase rounded-lg cursor-pointer text-[#0c141d] hover:bg-slate-50">
                            Cancelar
                        </button>
                        <button type="submit" className="min-h-[40px] px-4 py-1.5 bg-[#e60000] hover:bg-[#cc0000] text-white font-bold text-xs uppercase rounded-lg shadow cursor-pointer transition-colors">
                            Enviar Ticket
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};