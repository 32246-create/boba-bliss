import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl transition-all ${
            t.type === 'error'
              ? 'bg-[#1D1112]/95 border-red-500/40 text-red-200'
              : t.type === 'info'
              ? 'bg-[#16151A]/95 border-gold-500/30 text-champagne'
              : 'bg-[#15130E]/95 border-gold-500/50 text-gold-300 shadow-gold'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          ) : t.type === 'info' ? (
            <Info className="w-5 h-5 text-gold-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-gold-400 shrink-0" />
          )}
          <span className="text-sm font-medium">{t.text}</span>
        </div>
      ))}
    </div>
  );
};
