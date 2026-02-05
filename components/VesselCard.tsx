
import React from 'react';
import { Vessel } from '../types';

interface VesselCardProps {
  vessel: Vessel;
  onDelete: (id: string) => void;
  onAnalyze: (vessel: Vessel) => void;
}

const VesselCard: React.FC<VesselCardProps> = ({ vessel, onDelete, onAnalyze }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Amarrada': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Ausente': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Activo': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Inactivo': return 'bg-rose-100 text-rose-700 border-rose-200';
      case 'En Reparación': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
      <div className="h-44 overflow-hidden relative">
        <img 
          src={vessel.imageUrl || `https://picsum.photos/seed/${vessel.id}/400/300`} 
          alt={vessel.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute top-4 right-4">
          <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm ${getStatusColor(vessel.status)}`}>
            {vessel.status}
          </span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900/80 to-transparent p-6">
          <p className="text-indigo-300 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{vessel.type}</p>
          <h3 className="text-white text-lg font-black uppercase truncate tracking-tight">{vessel.name || 'S/N'}</h3>
        </div>
      </div>
      
      <div className="p-6">
        <div className="flex flex-col gap-2 mb-6">
          <div className="flex items-center gap-3 text-slate-400">
            <i className="fa-solid fa-hashtag text-[10px]"></i>
            <p className="text-[10px] font-black uppercase tracking-widest truncate">{vessel.registrationNumber}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 text-xs">
              <i className="fa-solid fa-user"></i>
            </div>
            <p className="text-sm font-black text-slate-800 truncate uppercase tracking-tight">{vessel.clientName}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={() => onAnalyze(vessel)}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-95"
          >
            <i className="fa-solid fa-wand-magic-sparkles text-sm"></i>
            Análisis IA
          </button>
          <button 
            onClick={() => onDelete(vessel.id)}
            className="w-12 h-12 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-xl transition-colors border border-slate-100 hover:border-rose-100 active:scale-95"
            title="Eliminar Registro"
          >
            <i className="fa-solid fa-trash-can text-sm"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default VesselCard;
