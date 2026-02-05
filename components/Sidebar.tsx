
import React from 'react';
import { AppView } from '../types';

interface SidebarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, isOpen, onClose }) => {
  const menuItems = [
    { id: 'registros', label: 'Registros', icon: 'fa-ship' },
    { id: 'mensualidad', label: 'Mensualidad', icon: 'fa-calendar-check' },
    { id: 'clientes', label: 'Clientes', icon: 'fa-users' },
    { id: 'cuentas', label: 'Cuentas', icon: 'fa-file-invoice-dollar' },
  ];

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed md:sticky top-0 left-0 z-50
        w-72 bg-slate-900 text-slate-400 flex flex-col h-screen 
        transition-all duration-300 ease-in-out border-r border-slate-800
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 flex flex-col gap-2">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-indigo-600 w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <i className="fa-solid fa-anchor text-white text-xl"></i>
            </div>
            <h1 className="text-white font-black text-xl tracking-tight leading-none uppercase">
              Muelle<br/><span className="text-indigo-400">Mar y Tierra</span>
            </h1>
          </div>
          <div className="h-1 w-12 bg-indigo-500/30 rounded-full"></div>
        </div>

        <nav className="flex-1 px-6 space-y-1.5 mt-4">
          <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Menú Principal</p>
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onViewChange(item.id as AppView);
                onClose();
              }}
              className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all group ${
                currentView === item.id
                  ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-900/40'
                  : 'hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <i className={`fa-solid ${item.icon} w-5 text-center transition-transform group-hover:scale-110 ${currentView === item.id ? 'text-white' : 'text-slate-500 group-hover:text-indigo-400'}`}></i>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6 mt-auto">
          <div className="p-4 bg-slate-800/40 rounded-[2rem] border border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-sm shadow-inner">
                AD
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-white truncate uppercase tracking-tighter">Admin Naval</p>
                <p className="text-[10px] text-slate-500 font-bold truncate">V2.5 Professional</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
