
import React, { useEffect, useRef, useMemo } from 'react';
import { Vessel, Client } from './types';
import VesselForm from './components/VesselForm';
import Sidebar from './components/Sidebar';
import { useStore } from './store';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const App: React.FC = () => {
  const store = useStore();
  const ticketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    store.fetchData();
  }, []);

  const accountStats = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const filterByDateRange = (startDate: Date) => store.transactions.filter(t => new Date(t.timestamp) >= startDate);

    return [
      { label: 'Hoy', range: today },
      { label: 'Esta Semana', range: weekStart },
      { label: 'Este Mes', range: monthStart },
      { label: 'Este Año', range: yearStart },
    ].map(s => {
      const filtered = filterByDateRange(s.range);
      const totalAbonos = filtered.filter(t => t.isInitialDeposit).reduce((acc, curr) => acc + curr.amount, 0);
      const totalHora = filtered.filter(t => t.type === 'Hora' && !t.isInitialDeposit).reduce((acc, curr) => acc + curr.amount, 0);
      const descHora = filtered.filter(t => t.type === 'Hora').reduce((acc, curr) => acc + (curr.discount || 0), 0);
      const totalMensual = filtered.filter(t => t.type === 'Mensualidad' && !t.isInitialDeposit).reduce((acc, curr) => acc + curr.amount, 0);
      const descMensual = filtered.filter(t => t.type === 'Mensualidad').reduce((acc, curr) => acc + (curr.discount || 0), 0);
      const totalRecaudado = totalAbonos + totalHora + totalMensual;
      return { ...s, totalHora, descHora, totalMensual, descMensual, totalAbonos, totalRecaudado };
    });
  }, [store.transactions]);

  const handleExportPDF = () => {
    const doc = new jsPDF('landscape'); 
    const now = new Date();
    const indigoColor: [number, number, number] = [79, 70, 229]; 
    doc.setFontSize(22);
    doc.setTextColor(indigoColor[0], indigoColor[1], indigoColor[2]);
    doc.text("MUELLE MAR Y TIERRA", 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("REPORTE FINANCIERO CONSOLIDADO", 14, 28);
    autoTable(doc, {
      startY: 54,
      head: [['Periodo', 'Amarre (H)', 'Desc. Hora', 'Mensualidad', 'Desc. Mensual', 'Abonos', 'Total']],
      body: accountStats.map(s => [
        s.label, `$${s.totalHora.toLocaleString('es-ES')}`, `$${s.descHora.toLocaleString('es-ES')}`,
        `$${s.totalMensual.toLocaleString('es-ES')}`, `$${s.descMensual.toLocaleString('es-ES')}`,
        `$${s.totalAbonos.toLocaleString('es-ES')}`, `$${s.totalRecaudado.toLocaleString('es-ES')}`
      ]),
      headStyles: { fillColor: indigoColor },
      theme: 'grid'
    });
    doc.save(`Reporte_Muelle_${now.toISOString().split('T')[0]}.pdf`);
  };

  const clientsWithVessels = useMemo(() => {
    const clientsMap = new Map<string, { client: Client, vesselNames: string[] }>();
    store.vessels.forEach(v => {
      const key = v.clientEmail.toLowerCase() || v.clientName.toLowerCase();
      if (!clientsMap.has(key)) {
        clientsMap.set(key, {
          client: { id: v.id, name: v.clientName, phone: v.clientPhone, email: v.clientEmail, address: v.clientAddress, vesselsCount: 1 },
          vesselNames: [v.name || 'SIN NOMBRE']
        });
      } else {
        const entry = clientsMap.get(key)!;
        entry.client.vesselsCount += 1;
        if (v.name && !entry.vesselNames.includes(v.name)) entry.vesselNames.push(v.name);
      }
    });
    return Array.from(clientsMap.values());
  }, [store.vessels]);

  const monthlyClientsWithVessels = useMemo(() => {
    const clientsMap = new Map<string, { client: Client, vessels: Vessel[] }>();
    store.vessels.filter(v => (v.monthlyFee || 0) > 0).forEach(v => {
      const key = v.clientEmail.toLowerCase() || v.clientName.toLowerCase();
      if (!clientsMap.has(key)) {
        clientsMap.set(key, {
          client: { id: v.id, name: v.clientName, phone: v.clientPhone, email: v.clientEmail, address: v.clientAddress, vesselsCount: 1 },
          vessels: [v]
        });
      } else {
        const entry = clientsMap.get(key)!;
        entry.vessels.push(v);
      }
    });
    return Array.from(clientsMap.values());
  }, [store.vessels]);

  const openDepartureModal = (vessel: Vessel) => {
    const now = new Date();
    const entryTime = new Date(vessel.entryTimestamp);
    const diffMs = now.getTime() - entryTime.getTime();
    const periods = Math.ceil((diffMs / (1000 * 60 * 60)) / 12) || 1;
    const grossTotal = periods * 25000;
    const netTotal = grossTotal - (vessel.deposit || 0);
    
    store.setExitGrossTotal(grossTotal);
    store.setExitDiscount(0);
    store.setExitPaymentMade(netTotal > 0 ? netTotal : 0);
    store.setDepartureVessel(vessel);
  };

  const printAnyTicket = (ref: React.RefObject<HTMLDivElement>) => {
    const content = ref.current?.innerHTML;
    if (!content) return;
    const win = window.open('', '', 'width=400,height=600');
    win?.document.write(`<html><head><script src="https://cdn.tailwindcss.com"></script></head><body class="p-4 font-mono text-xs"><div class="max-w-[280px] mx-auto">${content}</div><script>setTimeout(()=> {window.print(); window.close();}, 500)</script></body></html>`);
    win?.document.close();
  };

  const renderAccountsView = () => (
    <div className="space-y-10 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
        <div>
          <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight leading-none">Cuentas y Reportes</h2>
          <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">Gestión financiera consolidada del muelle</p>
        </div>
        <button onClick={handleExportPDF} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95 flex items-center gap-3">
          <i className="fa-solid fa-file-pdf text-lg"></i> Exportar Auditoría PDF
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {accountStats.map((s, idx) => (
          <div key={idx} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-6 hover:shadow-lg transition-all group">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{s.label}</span>
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <i className="fa-solid fa-vault text-lg"></i>
              </div>
            </div>
            <div>
              <p className="text-4xl font-black text-slate-800 tracking-tighter">${s.totalRecaudado.toLocaleString('es-ES')}</p>
            </div>
            <div className="pt-6 border-t border-slate-50 space-y-3">
              <div className="flex justify-between items-center"><span className="text-[10px] font-black text-slate-400 uppercase">Amarre (H)</span><span className="text-xs font-black text-indigo-600">${s.totalHora.toLocaleString('es-ES')}</span></div>
              <div className="flex justify-between items-center"><span className="text-[10px] font-black text-slate-400 uppercase">Mensual</span><span className="text-xs font-black text-emerald-600">${s.totalMensual.toLocaleString('es-ES')}</span></div>
              <div className="flex justify-between items-center"><span className="text-[10px] font-black text-slate-400 uppercase">Abonos</span><span className="text-xs font-black text-amber-600">${s.totalAbonos.toLocaleString('es-ES')}</span></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Historial de Transacciones</h3>
          <div className="relative w-72">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
            <input type="text" placeholder="Filtrar por cliente..." className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500" value={store.searchTerm} onChange={(e) => store.setSearchTerm(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1000px]">
            <thead className="bg-white text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
              <tr>
                <th className="px-8 py-5">Ingreso</th>
                <th className="px-8 py-5">Salida/Pago</th>
                <th className="px-8 py-5">Cliente</th>
                <th className="px-8 py-5">Barco</th>
                <th className="px-8 py-5">Tipo</th>
                <th className="px-8 py-5 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {store.transactions.filter(t => t.clientName.toLowerCase().includes(store.searchTerm.toLowerCase())).map(t => (
                <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-5 text-xs font-bold text-slate-400 uppercase tracking-tighter">{t.entryTimestamp ? new Date(t.entryTimestamp).toLocaleString('es-ES') : 'N/A'}</td>
                  <td className="px-8 py-5 text-xs font-black text-slate-600 uppercase tracking-tighter">{new Date(t.timestamp).toLocaleString('es-ES')}</td>
                  <td className="px-8 py-5 text-xs font-black text-slate-800 uppercase">{t.clientName}</td>
                  <td className="px-8 py-5 text-xs font-bold text-slate-500 uppercase">{t.vesselName}</td>
                  <td className="px-8 py-5">
                    <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-lg ${t.isInitialDeposit ? 'bg-amber-100 text-amber-700' : t.type === 'Hora' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {t.isInitialDeposit ? 'Abono Inicial' : t.type}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right"><span className="text-sm font-black text-slate-800">${t.amount.toLocaleString('es-ES')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    if (store.isRegistering) return <div className="max-w-5xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-8 duration-700"><VesselForm onSubmit={store.addVessel} onCancel={() => store.setRegistering(false)} isMonthly={store.currentView === 'mensualidad'} /></div>;

    switch (store.currentView) {
      case 'cuentas': return renderAccountsView();
      case 'mensualidad':
        const filteredMonthly = monthlyClientsWithVessels.filter(i => i.client.name.toLowerCase().includes(store.searchTerm.toLowerCase()) || i.vessels.some(v => v.name.toLowerCase().includes(store.searchTerm.toLowerCase())));
        return (
          <div className="space-y-10 animate-in fade-in duration-500">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
              <div><h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Cartera Mensual</h2><p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">Control de arrendamientos a largo plazo</p></div>
              <div className="flex gap-4 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-80">
                  <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                  <input type="text" placeholder="Buscar cliente..." className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all" value={store.searchTerm} onChange={(e) => store.setSearchTerm(e.target.value)} />
                </div>
                <button onClick={() => store.setRegistering(true)} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-95 flex items-center gap-3 transition-all">
                  <i className="fa-solid fa-plus"></i> Nuevo Contrato
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredMonthly.map(item => (
                <div key={item.client.id} onClick={() => store.setSelectedMonthlyClient(item)} className="bg-white border-2 border-slate-100 px-6 py-6 rounded-[2.5rem] shadow-sm hover:border-indigo-500 hover:shadow-xl transition-all cursor-pointer group flex flex-col gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-lg group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                      {item.client.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Inquilino</p>
                      <p className="text-sm font-black text-slate-800 uppercase truncate leading-tight">{item.client.name}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Flota amarrada</p>
                    {item.vessels.map((v, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        <i className="fa-solid fa-anchor text-[10px] text-indigo-400"></i>
                        <span className="text-[11px] font-black text-slate-600 uppercase truncate">{v.name || 'S/N'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                    <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">Ver Cuentas <i className="fa-solid fa-arrow-right"></i></span>
                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-50 group-hover:text-indigo-400 transition-colors"><i className="fa-solid fa-chevron-right text-[10px]"></i></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'clientes':
        const currentClients = clientsWithVessels.map(item => item.client).filter(c => c.name.toLowerCase().includes(store.searchTerm.toLowerCase()));
        return (
          <div className="space-y-10 animate-in fade-in duration-500">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
              <div><h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Directorio Naval</h2><p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">Base de datos de propietarios y armadores</p></div>
              <div className="relative w-full lg:w-80">
                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                <input type="text" placeholder="Buscar..." className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none" value={store.searchTerm} onChange={(e) => store.setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden overflow-x-auto">
              <table className="w-full text-left min-w-[900px]">
                <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr><th className="px-8 py-6">Armador</th><th className="px-8 py-6">Contacto</th><th className="px-8 py-6 text-center">Naves</th><th className="px-8 py-6 text-right">Acciones</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {currentClients.map(client => (
                    <tr key={client.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6 font-black text-slate-700 uppercase text-sm tracking-tight">{client.name}</td>
                      <td className="px-8 py-6">
                        <p className="text-xs text-slate-600 font-black tracking-tight">{client.phone}</p>
                        <p className="text-[10px] text-slate-400 font-bold lowercase opacity-80">{client.email}</p>
                      </td>
                      <td className="px-8 py-6 text-center"><span className="bg-indigo-50 text-indigo-600 px-4 py-1.5 rounded-xl font-black text-[10px] border border-indigo-100">{client.vesselsCount} BARCOS</span></td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all">
                          <button onClick={() => store.setEditingClient({ ...client })} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"><i className="fa-solid fa-pen-to-square text-sm"></i></button>
                          <button onClick={() => store.setDeletingClient(client)} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all shadow-sm"><i className="fa-solid fa-trash-can text-sm"></i></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'registros':
      default:
        const currentV = store.vessels.filter(v => (v.status === 'Amarrada' || v.status === 'Ausente') && (v.name.toLowerCase().includes(store.searchTerm.toLowerCase()) || v.registrationNumber.toLowerCase().includes(store.searchTerm.toLowerCase()) || v.clientName.toLowerCase().includes(store.searchTerm.toLowerCase())));
        return (
          <div className="space-y-10 animate-in fade-in duration-500">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
              <div><h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Tráfico Marítimo</h2><p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">Embarcaciones actualmente en muelle</p></div>
              <div className="flex gap-4 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-96">
                  <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                  <input type="text" placeholder="Barco, matrícula o dueño..." className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all" value={store.searchTerm} onChange={(e) => store.setSearchTerm(e.target.value)} />
                </div>
                <button onClick={() => store.setRegistering(true)} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-95 flex items-center gap-3 transition-all"><i className="fa-solid fa-anchor"></i> Registrar Entrada</button>
              </div>
            </div>
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[1000px]">
                  <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr><th className="px-8 py-6">Propietario</th><th className="px-8 py-6">Nave Info</th><th className="px-8 py-6">Categoría</th><th className="px-8 py-6 text-center">Ingreso</th><th className="px-8 py-6 text-right">Acciones de Flota</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {currentV.map(v => (
                      <tr key={v.id} className="hover:bg-slate-50/30 transition-colors group">
                        <td className="px-8 py-6"><span className="font-black text-slate-700 uppercase text-xs tracking-tight">{v.clientName}</span><p className="text-[10px] text-slate-400 font-bold">{v.clientPhone}</p></td>
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                            <span className="font-black text-slate-900 uppercase text-sm tracking-tighter">{v.name || 'S/N'}</span>
                            <span className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${v.status === 'Amarrada' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>{v.status === 'Amarrada' ? 'Muelle' : 'Navegando'}</span>
                          </div>
                          <span className="text-[10px] text-indigo-400 font-black uppercase tracking-[0.1em]">{v.registrationNumber}</span>
                        </td>
                        <td className="px-8 py-6"><span className="text-[10px] font-black text-slate-500 uppercase bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">{v.type}</span></td>
                        <td className="px-8 py-6 text-center">
                          <p className="text-xs font-black text-slate-700 uppercase tracking-tighter">{new Date(v.entryTimestamp).toLocaleDateString('es-ES')}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase">{new Date(v.entryTimestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                        </td>
                        <td className="px-8 py-6 text-right">
                          {v.monthlyFee > 0 ? (
                            <button onClick={() => store.togglePresence(v)} className={`px-5 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all border shadow-sm active:scale-95 ${v.status === 'Amarrada' ? 'bg-amber-50 border-amber-100 text-amber-600 hover:bg-amber-600 hover:text-white' : 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-600 hover:text-white'}`}>
                              {v.status === 'Amarrada' ? 'Zarpar (Ausente)' : 'Anclar (Llegada)'}
                            </button>
                          ) : (
                            <button onClick={() => openDepartureModal(v)} className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white px-5 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all border border-rose-100 active:scale-95 shadow-sm">Liquidar y Retirar</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
    }
  };

  const balanceDeparture = store.exitGrossTotal - (store.departureVessel?.deposit || 0) - store.exitDiscount;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 relative overflow-x-hidden font-['Inter']">
      <Sidebar currentView={store.currentView} onViewChange={store.setCurrentView} isOpen={store.isSidebarOpen} onClose={() => store.setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col w-full min-w-0">
        <header className="md:hidden bg-slate-900 text-white p-6 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 w-8 h-8 rounded-lg flex items-center justify-center"><i className="fa-solid fa-anchor text-white text-sm"></i></div>
            <span className="font-black text-sm tracking-widest uppercase">Muelle Mar y Tierra</span>
          </div>
          <button onClick={() => store.setSidebarOpen(true)} className="w-10 h-10 flex items-center justify-center bg-slate-800 rounded-xl text-slate-300"><i className="fa-solid fa-bars-staggered"></i></button>
        </header>

        <main className="flex-1 p-6 lg:p-12 max-w-[1600px] mx-auto w-full overflow-y-auto">
          {renderContent()}
        </main>
      </div>

      {store.selectedMonthlyClient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[300] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300 border border-slate-200">
            <div className="p-8 bg-indigo-600 text-white flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70 mb-1">Detalle de Cobros</p>
                <h3 className="text-3xl font-black uppercase tracking-tighter leading-none">{store.selectedMonthlyClient.client.name}</h3>
              </div>
              <button onClick={() => store.setSelectedMonthlyClient(null)} className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-2xl flex items-center justify-center transition-colors border border-white/20"><i className="fa-solid fa-xmark text-xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-10">
              {store.selectedMonthlyClient.vessels.map(v => {
                const discount = v.discount || 0;
                const balance = v.monthlyFee - discount - v.deposit;
                return (
                  <div key={v.id} className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100 shadow-sm space-y-8">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-md border border-slate-100"><i className="fa-solid fa-ship text-2xl"></i></div>
                        <div>
                          <p className="text-xl font-black text-slate-800 uppercase leading-none tracking-tighter">{v.name || 'S/N'}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{v.registrationNumber}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Costo Base</p>
                        <p className="text-2xl font-black text-slate-800 tracking-tighter">${v.monthlyFee.toLocaleString('es-ES')}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-3 tracking-widest">Descuento Mensual</p>
                        <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">$</span><input type="number" value={discount} onChange={(e) => store.updateVessel({ ...v, discount: parseFloat(e.target.value) || 0 })} className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/10 font-black text-slate-700 text-lg" /></div>
                      </div>
                      <div className="bg-white p-6 rounded-2xl border border-slate-200">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-3 tracking-widest">Registrar Nuevo Abono</p>
                        <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-emerald-500 text-lg">$</span><input type="number" placeholder="0.00" value={store.currentPaymentAmount || ''} onChange={(e) => store.setCurrentPaymentAmount(parseFloat(e.target.value) || 0)} className="w-full pl-10 pr-4 py-3 bg-emerald-50 border border-emerald-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 font-black text-emerald-700 text-xl" /></div>
                      </div>
                    </div>
                    <div className="bg-slate-900 text-white rounded-[1.5rem] p-8 shadow-2xl shadow-slate-900/20">
                      <div className="space-y-3 mb-6 opacity-70">
                        <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest"><span>Tarifa Mensual Bruta:</span><span>${v.monthlyFee.toLocaleString('es-ES')}</span></div>
                        <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest text-rose-400"><span>Descuento Especial:</span><span>-${discount.toLocaleString('es-ES')}</span></div>
                        <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest text-emerald-400 border-t border-white/10 pt-3"><span>Abonado a la Fecha:</span><span>${v.deposit.toLocaleString('es-ES')}</span></div>
                      </div>
                      <div className="pt-6 border-t border-white/20 flex justify-between items-end">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Saldo Pendiente:</span>
                        <span className={`text-4xl font-black tracking-tighter ${balance > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>${balance.toLocaleString('es-ES')}</span>
                      </div>
                    </div>
                    <button onClick={() => store.processMonthlyPayment(v)} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-4 uppercase tracking-[0.2em] text-xs active:scale-95"><i className="fa-solid fa-print text-lg"></i> Registrar Pago y Ticket</button>
                  </div>
                );
              })}
            </div>
            <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4"><button onClick={() => store.setSelectedMonthlyClient(null)} className="flex-1 bg-slate-900 text-white font-black py-5 rounded-2xl shadow-lg active:scale-95 transition-all uppercase tracking-widest text-xs">Finalizar Gestión</button></div>
          </div>
        </div>
      )}

      {store.departureVessel && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[300] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-200">
            <h3 className="text-2xl font-black text-slate-800 mb-8 uppercase tracking-tight">Cierre de Estadía</h3>
            <div className="space-y-6 mb-10">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-3">
                <div className="flex justify-between items-center text-xs font-bold text-slate-400 uppercase"><span>Costo Bruto:</span><span className="text-slate-700">${store.exitGrossTotal.toLocaleString('es-ES')}</span></div>
                <div className="flex justify-between items-center text-xs font-bold text-slate-400 uppercase"><span>Depósito Previo:</span><span className="text-emerald-600">-${(store.departureVessel.deposit || 0).toLocaleString('es-ES')}</span></div>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Descuento de Salida</p>
                <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-300">$</span><input type="number" value={store.exitDiscount} onChange={(e) => store.setExitDiscount(parseFloat(e.target.value) || 0)} className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-black text-slate-700" /></div>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Monto Pagado Hoy</p>
                <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-emerald-500 text-lg">$</span><input type="number" value={store.exitPaymentMade} onChange={(e) => store.setExitPaymentMade(parseFloat(e.target.value) || 0)} className="w-full pl-10 pr-4 py-4 bg-emerald-50 border border-emerald-100 rounded-xl outline-none font-black text-emerald-700 text-xl" /></div>
              </div>
              <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-2 shadow-xl shadow-slate-900/20">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase opacity-60"><span>Saldo Final Pendiente:</span></div>
                <div className="flex justify-between items-end border-t border-white/10 pt-3"><span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Restante:</span><span className={`text-3xl font-black tracking-tighter ${balanceDeparture > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>${(balanceDeparture - store.exitPaymentMade).toLocaleString('es-ES')}</span></div>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <button onClick={() => store.processDeparture()} className="w-full bg-indigo-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-indigo-100 flex items-center justify-center gap-3 active:scale-95 transition-all uppercase tracking-widest text-xs"><i className="fa-solid fa-flag-checkered text-lg"></i> Procesar Salida</button>
              <button onClick={() => store.setDepartureVessel(null)} className="w-full bg-slate-100 text-slate-500 font-black py-4 rounded-2xl uppercase tracking-widest text-[10px]">Anular</button>
            </div>
          </div>
        </div>
      )}

      {store.showTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[400] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-500 border border-slate-200">
            <div ref={ticketRef} className="border-4 border-dotted border-slate-200 p-8 rounded-3xl bg-white mb-8 font-mono text-[10px] text-slate-800 shadow-inner">
              <div className="text-center border-b-2 border-slate-200 pb-6 mb-6">
                <h4 className="font-black text-xl tracking-tighter leading-none mb-1">MUELLE MAR Y TIERRA</h4>
                <p className="uppercase text-[8px] font-black text-slate-400 tracking-[0.3em]">Software de Control V2.5</p>
              </div>
              <div className="space-y-2 uppercase font-black tracking-tighter border-b-2 border-slate-100 pb-4">
                <p className="flex justify-between"><span>FECHA:</span><span>{new Date().toLocaleDateString('es-ES')}</span></p>
                <p className="flex justify-between"><span>BARCO:</span><span className="text-indigo-600">{store.showTicket.name || 'S/N'}</span></p>
                <p className="flex justify-between"><span>MATRÍCULA:</span><span>{store.showTicket.registrationNumber}</span></p>
                <p className="flex justify-between"><span>CLIENTE:</span><span>{store.showTicket.clientName.substring(0,18)}</span></p>
              </div>
              <div className="mt-6 space-y-2 text-right font-black">
                {store.isMonthlyReceipt ? (
                  <>
                    <p className="flex justify-between text-[9px] text-slate-400"><span>MENSUALIDAD:</span><span>${store.showTicket.monthlyFee.toLocaleString('es-ES')}</span></p>
                    <p className="flex justify-between text-[9px] text-rose-500"><span>DESC:</span><span>-${(store.showTicket.discount || 0).toLocaleString('es-ES')}</span></p>
                    <p className="flex justify-between border-t-2 border-slate-900 pt-2 text-indigo-600 text-sm"><span>TOTAL PAGO:</span><span>${store.currentPaymentAmount.toLocaleString('es-ES')}</span></p>
                  </>
                ) : store.isCheckoutTicket ? (
                  <>
                    <p className="flex justify-between text-[9px] text-slate-400"><span>TIEMPO TOTAL:</span><span>${store.exitGrossTotal.toLocaleString('es-ES')}</span></p>
                    <p className="flex justify-between text-[9px] text-emerald-500"><span>ABONO INIC:</span><span>-${(store.showTicket.deposit || 0).toLocaleString('es-ES')}</span></p>
                    <p className="flex justify-between border-t-2 border-slate-900 pt-2 text-indigo-600 text-sm"><span>LIQUIDADO:</span><span>${store.exitPaymentMade.toLocaleString('es-ES')}</span></p>
                  </>
                ) : (
                  <>
                    <p className="flex justify-between text-indigo-600 text-sm pt-2"><span>ABONO INGRESO:</span><span>${(store.showTicket.deposit || 0).toLocaleString('es-ES')}</span></p>
                  </>
                )}
              </div>
              <div className="mt-8 pt-4 border-t-2 border-slate-100 text-center text-[8px] font-black text-slate-300 tracking-[0.4em] uppercase">Gracias por su confianza</div>
            </div>
            <button onClick={() => printAnyTicket(ticketRef)} className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl mb-3 flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all uppercase tracking-widest text-xs"><i className="fa-solid fa-print"></i> Imprimir</button>
            <button onClick={() => store.setShowTicket(null)} className="w-full bg-indigo-100 text-indigo-600 font-black py-4 rounded-2xl uppercase tracking-widest text-xs">Cerrar</button>
          </div>
        </div>
      )}

      {store.editingClient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[300] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] p-10 w-full max-lg shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-300">
            <h3 className="text-2xl font-black text-slate-800 mb-8 uppercase tracking-tight flex items-center gap-3"><i className="fa-solid fa-user-edit text-indigo-600"></i> Editar Datos</h3>
            <form onSubmit={(e) => { e.preventDefault(); store.updateClientInfo(store.editingClient!); }} className="space-y-5">
              <input type="text" required value={store.editingClient.name} onChange={e => store.setEditingClient({...store.editingClient!, name: e.target.value})} placeholder="Nombre" className="w-full p-5 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              <input type="text" required value={store.editingClient.phone} onChange={e => store.setEditingClient({...store.editingClient!, phone: e.target.value})} placeholder="Teléfono" className="w-full p-5 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              <input type="email" required value={store.editingClient.email} onChange={e => store.setEditingClient({...store.editingClient!, email: e.target.value})} placeholder="Correo" className="w-full p-5 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              <input type="text" required value={store.editingClient.address} onChange={e => store.setEditingClient({...store.editingClient!, address: e.target.value})} placeholder="Dirección" className="w-full p-5 rounded-2xl bg-slate-50 border-none ring-1 ring-slate-200 font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              <div className="flex gap-4 pt-6"><button type="submit" className="flex-1 bg-indigo-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-indigo-100 uppercase tracking-widest text-xs active:scale-95">Guardar Cambios</button><button type="button" onClick={() => store.setEditingClient(null)} className="px-8 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-[10px]">Cerrar</button></div>
            </form>
          </div>
        </div>
      )}

      {store.deletingClient && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[300] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl text-center border border-slate-100 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6 text-3xl shadow-sm"><i className="fa-solid fa-triangle-exclamation"></i></div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">¿Eliminar Cliente?</h3>
            <p className="text-slate-500 font-medium mb-10 text-sm">Esta acción es irreversible y eliminará todos los registros asociados a <strong className="text-slate-800">{store.deletingClient.name}</strong>.</p>
            <div className="flex flex-col gap-3"><button onClick={() => store.deleteVessel(store.deletingClient!.id)} className="w-full bg-rose-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-rose-200 uppercase tracking-widest text-xs active:scale-95 transition-all">Confirmar Baja</button><button onClick={() => store.setDeletingClient(null)} className="w-full bg-slate-100 text-slate-500 font-black py-4 rounded-2xl uppercase tracking-widest text-[10px]">Mantener Registro</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
