
import { Vessel, VesselType, Transaction } from '../types';

const INITIAL_VESSELS: Vessel[] = [
  {
    id: '1',
    clientName: 'Juan Pérez',
    clientPhone: '+34 600 000 000',
    clientAddress: 'Calle del Mar 12, Valencia',
    clientEmail: 'juan.perez@email.com',
    registrationNumber: '7ª-VI-2-1234',
    name: 'Stella Maris',
    type: VesselType.BOTE_PESQUERO,
    color: 'Blanco y Azul',
    items: 'Redes de arrastre, GPS Garmin, Radio VHF',
    length: 24.5,
    breadth: 6.2,
    grossTonnage: 120,
    status: 'Amarrada',
    deposit: 50000,
    monthlyFee: 150000,
    monthsCount: 1,
    discount: 0,
    registrationDate: '15/01/2023',
    entryTimestamp: new Date(2023, 0, 14, 10, 30).toISOString()
  }
];

class DatabaseService {
  private vessels: Vessel[] = [...INITIAL_VESSELS];
  private transactions: Transaction[] = [];

  async getAllVessels(): Promise<Vessel[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return [...this.vessels];
  }

  async addVessel(vesselData: Omit<Vessel, 'id' | 'registrationDate' | 'status' | 'entryTimestamp'>): Promise<Vessel> {
    const now = new Date();
    const newVessel: Vessel = {
      ...vesselData,
      status: 'Amarrada',
      id: Math.random().toString(36).substr(2, 9),
      registrationDate: now.toLocaleDateString('es-ES'),
      entryTimestamp: now.toISOString(),
      monthsCount: 1,
      discount: 0
    };
    this.vessels.unshift(newVessel);
    return newVessel;
  }

  async deleteVessel(id: string): Promise<boolean> {
    const index = this.vessels.findIndex(v => v.id === id);
    if (index !== -1) {
      this.vessels.splice(index, 1);
      return true;
    }
    return false;
  }

  async updateVessel(updatedVessel: Vessel): Promise<Vessel> {
    const index = this.vessels.findIndex(v => v.id === updatedVessel.id);
    if (index !== -1) {
      this.vessels[index] = updatedVessel;
      return updatedVessel;
    }
    throw new Error('Vessel not found');
  }

  async addTransaction(transaction: Omit<Transaction, 'id' | 'timestamp'>): Promise<Transaction> {
    const newTransaction: Transaction = {
      ...transaction,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    this.transactions.unshift(newTransaction);
    return newTransaction;
  }

  async getTransactions(): Promise<Transaction[]> {
    return [...this.transactions];
  }
}

export const dbService = new DatabaseService();
