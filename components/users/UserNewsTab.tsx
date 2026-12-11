'use client';

import React from 'react';
import { NewsPost, UserRole } from '@/lib/types';

interface UserNewsTabProps {
  news: NewsPost[];
  userRole: UserRole;
}

export const UserNewsTab: React.FC<UserNewsTabProps> = ({ news, userRole }) => {
  const userScope =
    userRole === 'admin' ? 'admins' : userRole === 'viewer' ? 'viewers' : 'users';

  const visibleNews = news.filter((item) => {
    const isActive = item.status !== 'inactive';
    const scopes =
      item.scopes && item.scopes.length > 0
        ? item.scopes
        : ['anonymous', 'users', 'viewers', 'admins'];
    return isActive && scopes.includes(userScope);
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider tabular-nums text-[#0c141d]">
            Comunicados Oficiales & Noticias ({visibleNews.length})
          </h3>
          <p className="text-xs text-[#3a4c60]">
            Boletines informativos sobre los avances del censo de la Faja Petrolífera del Orinoco.
          </p>
        </div>
      </div>

      {visibleNews.length === 0 ? (
        <div className="text-center py-10 text-xs text-[#3a4c60]">
          No hay comunicados publicados actualmente para tu perfil.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleNews.map((item) => (
            <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[#3a4c60]">
                <span className="font-bold text-[#e60000] uppercase tracking-wider">{item.category}</span>
                <span className="tabular-nums">{item.date}</span>
              </div>
              <h4 className="text-sm font-bold text-[#0c141d]">{item.title}</h4>
              <p className="text-xs leading-relaxed text-[#3a4c60]">{item.content}</p>
              {item.showAuthor !== false && (
                <div className="pt-2 text-[10px] border-t border-slate-200 text-[#3a4c60]">
                  Publicado por: {item.author}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
