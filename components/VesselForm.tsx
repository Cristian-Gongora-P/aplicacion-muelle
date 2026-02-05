
import React, { useState } from 'react';
import { VesselType, Vessel } from '../types';

interface VesselFormProps {
  onSubmit: (vessel: Omit<Vessel, 'id' | 'registrationDate' | 'status' | 'entryTimestamp'>) => void;
  onCancel: () => void;
  isMonthly?: boolean;
}

const VesselForm: React.FC<VesselFormProps> = ({ onSubmit, onCancel, isMonthly = false }) => {
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    clientAddress: '',
    clientEmail: '',
    registrationNumber: '',
    name: '',
    type: VesselType.CANOA_FIBRA,
    color: '',
    items: '',
    length: 0,
    breadth: 0,
    grossTonnage: 0,
    deposit: 0,
    monthlyFee: 0
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: ['length', 'breadth', 'grossTonnage', 'deposit', 'monthlyFee'].includes(name)
        ? parseFloat(value) || 0
        : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const balance = formData.monthlyFee - formData.deposit;

  return (
    <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden max-w-4xl mx-auto">
      <div className="p-8 border-b border-slate-50 bg-gradient-to-r from-indigo-50/50 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-[1.25rem] flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <i className="fa-solid fa-file-circle-plus text-xl"></i>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight leading-none">
              {isMonthly ? 'Contrato Mensual' : 'Ingreso por Hora'}
            </h2>
            <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">Muelle Mar y Tierra Software</p>
          </div>
        </div>
        <button onClick={onCancel} className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-8 lg:p-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Columna Izquierda: Propietario */}
          <div className="lg:col-span-5 space-y-8">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-black">01</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Propietario</h3>
            </div>
            
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Nombre Completo</label>
                <input required name="clientName" value={formData.clientName} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-700 placeholder:text-slate-300" placeholder="Ej. Carlos Mendez" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Teléfono</label>
                  <input name="clientPhone" value={formData.clientPhone} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-700" placeholder="+57..." />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Correo</label>
                  <input type="email" name="clientEmail" value={formData.clientEmail} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-700" placeholder="correo@..." />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Dirección Residencia</label>
                <input name="clientAddress" value={formData.clientAddress} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-700" placeholder="Barrio / Ciudad" />
              </div>
            </div>
          </div>

          {/* Columna Derecha: Embarcación */}
          <div className="lg:col-span-7 space-y-8">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-black">02</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Detalles de Nave</h3>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Matrícula</label>
                <input name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-black text-slate-700 uppercase" placeholder="MAT-..." />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Nombre del Barco</label>
                <input name="name" value={formData.name} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-black text-slate-700 uppercase" placeholder="Ej. El Galeón" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Tipo de Embarcación</label>
                <select name="type" value={formData.type} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white font-bold text-slate-700">
                  {Object.values(VesselType).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Color Principal</label>
                <input name="color" value={formData.color} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-700" />
              </div>

              {isMonthly && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Costo Mensual</label>
                  <div className="relative">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    <input type="number" name="monthlyFee" value={formData.monthlyFee} onChange={handleChange} className="w-full pl-10 pr-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-black text-slate-700" />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Abono Inicial</label>
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">$</span>
                  <input type="number" name="deposit" value={formData.deposit} onChange={handleChange} className="w-full pl-10 pr-5 py-4 rounded-2xl bg-emerald-50/30 border-none ring-1 ring-emerald-100 focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-black text-emerald-700" />
                </div>
              </div>

              <div className="col-span-2 space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Artículos / Observaciones</label>
                <textarea name="items" value={formData.items} onChange={handleChange} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium text-slate-700 min-h-[100px]" placeholder="Liste equipos sensibles o estado de la nave..." />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-10 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
          <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 px-10 rounded-[1.5rem] transition-all shadow-xl shadow-indigo-200 active:scale-[0.98] flex items-center justify-center gap-3 uppercase tracking-widest text-xs">
            <i className="fa-solid fa-square-check text-lg"></i> Finalizar y Generar Ticket
          </button>
          <button type="button" onClick={onCancel} className="px-10 py-5 bg-slate-100 text-slate-500 font-black rounded-[1.5rem] hover:bg-slate-200 transition-all uppercase tracking-widest text-xs">
            Cerrar
          </button>
        </div>
      </form>
    </div>
  );
};

export default VesselForm;
