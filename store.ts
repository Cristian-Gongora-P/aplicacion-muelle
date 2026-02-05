
import { create } from 'zustand';
import { Vessel, Transaction, AppView, Client } from './types';
import { dbService } from './services/dbService';

interface AppState {
  // Data
  vessels: Vessel[];
  transactions: Transaction[];
  loading: boolean;
  
  // UI State
  currentView: AppView;
  isSidebarOpen: boolean;
  searchTerm: string;
  isRegistering: boolean;
  
  // Modal/Ticket State
  showTicket: Vessel | null;
  isCheckoutTicket: boolean;
  isMonthlyReceipt: boolean;
  selectedMonthlyClient: { client: Client; vessels: Vessel[] } | null;
  editingClient: Client | null;
  deletingClient: Client | null;
  departureVessel: Vessel | null;
  
  // Form/Payment temporary state
  currentPaymentAmount: number;
  exitGrossTotal: number;
  exitDiscount: number;
  exitPaymentMade: number;

  // Actions
  fetchData: () => Promise<void>;
  setCurrentView: (view: AppView) => void;
  setSidebarOpen: (open: boolean) => void;
  setSearchTerm: (term: string) => void;
  setRegistering: (reg: boolean) => void;
  setShowTicket: (ticket: Vessel | null, isCheckout?: boolean, isMonthly?: boolean) => void;
  setSelectedMonthlyClient: (data: { client: Client; vessels: Vessel[] } | null) => void;
  setEditingClient: (client: Client | null) => void;
  setDeletingClient: (client: Client | null) => void;
  setDepartureVessel: (vessel: Vessel | null) => void;
  setCurrentPaymentAmount: (amount: number) => void;
  setExitDiscount: (discount: number) => void;
  setExitPaymentMade: (amount: number) => void;
  setExitGrossTotal: (total: number) => void;

  // Business Logic Actions
  addVessel: (data: any) => Promise<void>;
  updateVessel: (vessel: Vessel) => Promise<void>;
  deleteVessel: (id: string) => Promise<void>;
  togglePresence: (vessel: Vessel) => Promise<void>;
  processDeparture: () => Promise<void>;
  processMonthlyPayment: (vessel: Vessel) => Promise<void>;
  updateClientInfo: (client: Client) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  vessels: [],
  transactions: [],
  loading: true,
  currentView: 'registros',
  isSidebarOpen: false,
  searchTerm: '',
  isRegistering: false,
  showTicket: null,
  isCheckoutTicket: false,
  isMonthlyReceipt: false,
  selectedMonthlyClient: null,
  editingClient: null,
  deletingClient: null,
  departureVessel: null,
  currentPaymentAmount: 0,
  exitGrossTotal: 0,
  exitDiscount: 0,
  exitPaymentMade: 0,

  fetchData: async () => {
    set({ loading: true });
    try {
      const vData = await dbService.getAllVessels();
      const tData = await dbService.getTransactions();
      set({ vessels: vData, transactions: tData });
    } finally {
      set({ loading: false });
    }
  },

  setCurrentView: (view) => set({ currentView: view, isRegistering: false, searchTerm: '' }),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setSearchTerm: (term) => set({ searchTerm: term }),
  setRegistering: (reg) => set({ isRegistering: reg }),
  setShowTicket: (vessel, isCheckout = false, isMonthly = false) => 
    set({ showTicket: vessel, isCheckoutTicket: isCheckout, isMonthlyReceipt: isMonthly }),
  setSelectedMonthlyClient: (data) => set({ selectedMonthlyClient: data }),
  setEditingClient: (client) => set({ editingClient: client }),
  setDeletingClient: (client) => set({ deletingClient: client }),
  setDepartureVessel: (vessel) => set({ departureVessel: vessel }),
  setCurrentPaymentAmount: (amount) => set({ currentPaymentAmount: amount }),
  setExitDiscount: (discount) => set({ exitDiscount: discount }),
  setExitPaymentMade: (amount) => set({ exitPaymentMade: amount }),
  setExitGrossTotal: (total) => set({ exitGrossTotal: total }),

  addVessel: async (data) => {
    const newVessel = await dbService.addVessel(data);
    if (newVessel.deposit > 0) {
      const trans = await dbService.addTransaction({
        vesselId: newVessel.id,
        clientName: newVessel.clientName,
        vesselName: newVessel.name || 'SIN NOMBRE',
        amount: newVessel.deposit,
        discount: 0,
        type: get().currentView === 'mensualidad' ? 'Mensualidad' : 'Hora',
        entryTimestamp: newVessel.entryTimestamp,
        isInitialDeposit: true
      });
      set(state => ({ transactions: [trans, ...state.transactions] }));
    }
    set(state => ({ 
      vessels: [newVessel, ...state.vessels],
      isRegistering: false,
      showTicket: newVessel,
      isCheckoutTicket: false,
      isMonthlyReceipt: false
    }));
  },

  updateVessel: async (vessel) => {
    const updated = await dbService.updateVessel(vessel);
    set(state => ({
      vessels: state.vessels.map(v => v.id === updated.id ? updated : v),
      selectedMonthlyClient: state.selectedMonthlyClient ? {
        ...state.selectedMonthlyClient,
        vessels: state.selectedMonthlyClient.vessels.map(v => v.id === updated.id ? updated : v)
      } : null
    }));
  },

  deleteVessel: async (id) => {
    await dbService.deleteVessel(id);
    set(state => ({ vessels: state.vessels.filter(v => v.id !== id) }));
  },

  togglePresence: async (vessel) => {
    const newStatus = vessel.status === 'Amarrada' ? 'Ausente' : 'Amarrada';
    const updated = await dbService.updateVessel({ ...vessel, status: newStatus });
    set(state => ({
      vessels: state.vessels.map(v => v.id === updated.id ? updated : v)
    }));
  },

  processDeparture: async () => {
    const { departureVessel, exitPaymentMade, exitDiscount } = get();
    if (!departureVessel) return;

    if (exitPaymentMade > 0) {
      const trans = await dbService.addTransaction({
        vesselId: departureVessel.id,
        clientName: departureVessel.clientName,
        vesselName: departureVessel.name || 'SIN NOMBRE',
        amount: exitPaymentMade,
        discount: exitDiscount,
        type: 'Hora',
        entryTimestamp: departureVessel.entryTimestamp,
        isInitialDeposit: false
      });
      set(state => ({ transactions: [trans, ...state.transactions] }));
    }

    await dbService.deleteVessel(departureVessel.id);
    set(state => ({
      vessels: state.vessels.filter(v => v.id !== departureVessel.id),
      departureVessel: null,
      showTicket: { ...departureVessel, discount: exitDiscount },
      isCheckoutTicket: true,
      isMonthlyReceipt: false
    }));
  },

  processMonthlyPayment: async (vessel) => {
    const { currentPaymentAmount } = get();
    if (currentPaymentAmount <= 0) return;

    const trans = await dbService.addTransaction({
      vesselId: vessel.id,
      clientName: vessel.clientName,
      vesselName: vessel.name || 'SIN NOMBRE',
      amount: currentPaymentAmount,
      discount: vessel.discount || 0,
      type: 'Mensualidad',
      entryTimestamp: vessel.entryTimestamp,
      isInitialDeposit: false
    });

    const updates = { 
      deposit: (vessel.deposit || 0) + currentPaymentAmount, 
      lastPaymentDate: new Date().toISOString().split('T')[0] 
    };
    
    const updated = await dbService.updateVessel({ ...vessel, ...updates });
    
    set(state => ({
      transactions: [trans, ...state.transactions],
      vessels: state.vessels.map(v => v.id === updated.id ? updated : v),
      selectedMonthlyClient: state.selectedMonthlyClient ? {
        ...state.selectedMonthlyClient,
        vessels: state.selectedMonthlyClient.vessels.map(v => v.id === updated.id ? updated : v)
      } : null,
      showTicket: updated,
      isCheckoutTicket: false,
      isMonthlyReceipt: true,
      currentPaymentAmount: 0
    }));
  },

  updateClientInfo: async (client) => {
    const { vessels } = get();
    const updatedVessels = await Promise.all(
      vessels.map(async (v) => {
        if (v.clientEmail.toLowerCase() === client.email.toLowerCase() || v.clientName.toLowerCase() === client.name.toLowerCase()) {
          return await dbService.updateVessel({ 
            ...v, 
            clientName: client.name, 
            clientPhone: client.phone, 
            clientEmail: client.email, 
            clientAddress: client.address 
          });
        }
        return v;
      })
    );
    set({ vessels: updatedVessels, editingClient: null });
  }
}));
