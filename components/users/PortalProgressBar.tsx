export const PortalProgressBar = ({ step1, step2, step3, step4 }: any) => (
    <div className="bg-[#0e1b29] rounded-full p-1.5 flex items-center shadow-2xl mb-8 border border-white/20 overflow-hidden">
        <div className="flex-1 flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${step1 ? 'bg-[#d9251d]' : 'bg-slate-700 text-slate-400'}`}>1</div>
                <span className={`text-xs font-bold ${step1 ? 'text-white' : 'text-slate-400'}`}>Registro</span>
            </div>
            <div className={`flex-1 h-px mx-4 ${step2 ? 'bg-[#d9251d]' : 'bg-white/20'}`}></div>
            <div className="flex items-center gap-2">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${step2 ? 'bg-[#d9251d]' : 'bg-slate-700 text-slate-400'}`}>2</div>
                <span className={`text-xs font-bold ${step2 ? 'text-white' : 'text-slate-400'}`}>Validación</span>
            </div>
            <div className={`flex-1 h-px mx-4 ${step3 ? 'bg-[#00439c]' : 'bg-white/20'}`}></div>
            <div className="flex items-center gap-2">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${step3 ? 'bg-[#00439c]' : 'bg-slate-700 text-slate-400'}`}>3</div>
                <span className={`text-xs font-bold ${step3 ? 'text-white' : 'text-slate-400'}`}>Pago</span>
            </div>
            <div className={`flex-1 h-px mx-4 ${step4 ? 'bg-emerald-500' : 'bg-white/20'}`}></div>
            <div className="flex items-center gap-2">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${step4 ? 'bg-emerald-500' : 'bg-slate-700 text-slate-400'}`}>4</div>
                <span className={`text-xs font-bold ${step4 ? 'text-white' : 'text-slate-400'}`}>Exportación</span>
            </div>
        </div>
    </div>
);