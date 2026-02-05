
export enum VesselType {
  CANOA_FIBRA = 'Canoa en fibra',
  BOTE_PESQUERO = 'Bote pesquero',
  CANOA_MEDIANA = 'Canoa mediana de carga',
  CANOA_GRANDE = 'Canoa grande de carga',
  BOTE_ANTILLANA = 'Bote antillana',
  BOTE_ECUATORIANO = 'Bote ecuatoriano',
  BOTE_TAXI = 'Bote taxi'
}

export type AppView = 'registros' | 'mensualidad' | 'clientes' | 'cuentas';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  vesselsCount: number;
}

export interface Transaction {
  id: string;
  vesselId: string;
  clientName: string;
  vesselName: string;
  amount: number;
  discount?: number;
  type: 'Hora' | 'Mensualidad';
  timestamp: string;
  entryTimestamp?: string;
  isInitialDeposit?: boolean;
}

export interface Vessel {
  id: string;
  // Client info
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  clientEmail: string;
  // Vessel info
  registrationNumber: string; // Matricula
  name: string;
  type: VesselType;
  color: string;
  items: string; // Articulos
  imageUrl?: string;
  deposit: number; // Abono
  monthlyFee: number; // Costo Mensual
  monthsCount?: number; // Cantidad de meses
  discount?: number; // Descuento
  lastPaymentDate?: string; // Fecha del último pago (Nuevo)
  // Technical info
  length: number;
  breadth: number;
  grossTonnage: number;
  status: 'Amarrada' | 'Ausente' | 'Activo' | 'Inactivo' | 'En Reparación';
  registrationDate: string; // Date string for display
  entryTimestamp: string; // ISO string with date and time
}

export interface AnalysisResult {
  summary: string;
  safetyScore: number;
  recommendations: string[];
}
