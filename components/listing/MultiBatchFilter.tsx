'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { PaymentBatch } from '@/lib/types';

export function matchesBatchFilter(batchId: string | undefined, selectedBatches: string[]): boolean {
  if (selectedBatches.length === 0) return true;
  if (!batchId) return selectedBatches.includes('unassigned');
  return selectedBatches.includes(batchId);
}

interface MultiBatchFilterProps {
  batches: PaymentBatch[];
  selectedBatches: string[];
  onChange: (next: string[]) => void;
  className?: string;
  buttonClassName?: string;
}

export const MultiBatchFilter: React.FC<MultiBatchFilterProps> = ({
  batches,
  selectedBatches,
  onChange,
  className = '',
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleValue = (val: string) => {
    if (selectedBatches.includes(val)) {
      onChange(selectedBatches.filter((v) => v !== val));
    } else {
      onChange([...selectedBatches, val]);
    }
  };

  const getSummaryLabel = () => {
    if (selectedBatches.length === 0) return 'Lotes: Todos';
    if (selectedBatches.length === 1) {
      if (selectedBatches[0] === 'unassigned') return 'Sin Lote';
      return batches.find((b) => b.id === selectedBatches[0])?.name || '1 Lote';
    }
    return `Lotes (${selectedBatches.length})`;
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`h-full min-h-[36px] px-2.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center justify-between gap-1.5 cursor-pointer whitespace-nowrap ${buttonClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 truncate max-w-[140px]">
          <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">{getSummaryLabel()}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-56 max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-slate-800">
          <button
            type="button"
            onClick={() => onChange([])}
            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
              selectedBatches.length === 0 ? 'font-bold text-indigo-700 bg-indigo-50/50' : 'text-slate-700'
            }`}
          >
            <span>Todos los lotes</span>
            {selectedBatches.length === 0 && <Check className="w-3.5 h-3.5 text-indigo-600" />}
          </button>

          <div className="h-px bg-slate-100 my-1" />

          <button
            type="button"
            onClick={() => toggleValue('unassigned')}
            className="w-full text-left px-3 py-2 text-xs flex items-center gap-2 hover:bg-slate-50"
          >
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                selectedBatches.includes('unassigned')
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {selectedBatches.includes('unassigned') && <Check className="w-3 h-3" />}
            </span>
            <span className="truncate font-medium">Sin Lote</span>
          </button>

          {batches.map((b) => {
            const checked = selectedBatches.includes(b.id);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => toggleValue(b.id)}
                className="w-full text-left px-3 py-2 text-xs flex items-center gap-2 hover:bg-slate-50"
              >
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                    checked
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {checked && <Check className="w-3 h-3" />}
                </span>
                <span className="truncate font-medium">{b.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
