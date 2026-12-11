import React, { useState, useEffect } from 'react';
import { Lock, Edit2 } from 'lucide-react';

export const PortalInfoTable = ({ currentUser, idPrefix, isLocked, onSave }: any) => {
    const [isEditing, setIsEditing] = useState(false);

    // 1. Initialize state with currentUser data
    const [form, setForm] = useState({
        fullName: currentUser.fullName || '',
        idNumber: currentUser.idNumber || '',
        idType: currentUser.idType ?? true,
        company: currentUser.company || ''
    });

    // 2. Sync state if currentUser changes (e.g., after async load or save)
    useEffect(() => {
        setForm({
            fullName: currentUser.fullName || '',
            idNumber: currentUser.idNumber || '',
            idType: currentUser.idType ?? true,
            company: currentUser.company || ''
        });
    }, [currentUser]);

    const handleSave = async () => {
        await onSave({ fullName: form.fullName, idNumber: form.idNumber, idType: form.idType, company: form.company });
        setIsEditing(false);
    };

    return (
        <div className={`bg-white rounded-2xl p-6 shadow-lg border border-white/10 text-[#0e1b29] ${isEditing ? 'ring-2 ring-[#00439c]' : ''}`}>
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-bold text-slate-500 uppercase">Ficha del Titular</h3>
                {isLocked ? <Lock className="w-4 h-4 text-slate-400" /> : <button onClick={() => setIsEditing(!isEditing)}><Edit2 className="w-4 h-4 text-[#00439c]" /></button>}
            </div>

            <div className="space-y-4">
                <div className="flex justify-between border-b pb-3">
                    <span className="text-sm text-slate-500">Nombre Legal</span>
                    {isEditing ? <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="border p-1 text-sm text-right rounded" /> : <span className="text-sm font-bold">{currentUser.fullName}</span>}
                </div>
                <div className="flex justify-between border-b pb-3">
                    <span className="text-sm text-slate-500">Cédula</span>
                    {isEditing ? (
                        <div className="flex gap-1">
                            <select value={form.idType ? 'V' : 'E'} onChange={e => setForm({ ...form, idType: e.target.value === 'V' })} className="border p-1 text-sm rounded"><option value="V">V</option><option value="E">E</option></select>
                            <input value={form.idNumber} onChange={e => setForm({ ...form, idNumber: e.target.value })} className="border p-1 text-sm w-20 rounded" />
                        </div>
                    ) : <span className="text-sm font-bold">{idPrefix}-{currentUser.idNumber}</span>}
                </div>
                <div className="flex justify-between border-b pb-3">
                    <span className="text-sm text-slate-500">Empresa</span>
                    {isEditing ? (
                        <select value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} className="border p-1 text-sm rounded">
                            <option value="">Seleccione...</option>
                            <option value="Ameriven">Ameriven</option>
                            <option value="Petrozuata">Petrozuata</option>
                            <option value="Otepi">Otepi</option>
                            <option value="Sincor">Sincor</option>
                            <option value="Costa Norte">Costa Norte</option>
                            <option value="Cerro Negro">Cerro Negro</option>
                            <option value="Apoyoman">Apoyoman</option>
                            <option value="Otros">Otros</option>
                        </select>
                    ) : <span className="text-sm font-bold">{currentUser.company || 'No registrada'}</span>}
                </div>
            </div>

            {isEditing && (
                <div className="mt-4 flex justify-end gap-2 border-t pt-3">
                    <button onClick={() => setIsEditing(false)} className="text-xs font-bold text-slate-500 px-3 py-1">Cancelar</button>
                    <button onClick={handleSave} className="text-xs font-bold bg-[#00439c] text-white px-3 py-1 rounded">Guardar</button>
                </div>
            )}
        </div>
    );
};