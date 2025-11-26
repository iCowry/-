
import { Injectable, signal, computed } from '@angular/core';
import { Debt, CollectionLog, NegotiationLog } from '../models';

@Injectable({
  providedIn: 'root',
})
export class DebtService {
  private readonly STORAGE_KEY = 'debts';
  debts = signal<Debt[]>([]);

  totalDebt = computed(() => this.debts().reduce((acc, debt) => acc + debt.remainingAmount, 0));
  totalMinPayment = computed(() => this.debts().reduce((acc, debt) => acc + debt.minPayment, 0));
  averageApr = computed(() => {
    const debtsWithApr = this.debts().filter(d => d.apr > 0);
    if (debtsWithApr.length === 0) return 0;
    const totalApr = debtsWithApr.reduce((acc, debt) => acc + debt.apr, 0);
    return totalApr / debtsWithApr.length;
  });

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const storedDebts = localStorage.getItem(this.STORAGE_KEY);
      if (storedDebts) {
        this.debts.set(JSON.parse(storedDebts));
      }
    } catch (e) {
      console.error('Error loading debts from storage', e);
      this.debts.set([]);
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.debts()));
    } catch (e) {
      console.error('Error saving debts to storage', e);
    }
  }

  addDebt(debt: Omit<Debt, 'id' | 'collectionLogs' | 'negotiationLogs'>) {
    const newDebt: Debt = {
      ...debt,
      id: crypto.randomUUID(),
      collectionLogs: [],
      negotiationLogs: [],
    };
    this.debts.update(debts => [...debts, newDebt]);
    this.saveToStorage();
  }

  updateDebt(updatedDebt: Debt) {
    this.debts.update(debts =>
      debts.map(debt => (debt.id === updatedDebt.id ? updatedDebt : debt))
    );
    this.saveToStorage();
  }

  deleteDebt(id: string) {
    this.debts.update(debts => debts.filter(debt => debt.id !== id));
    this.saveToStorage();
  }
  
  getDebtById(id: string): Debt | undefined {
    return this.debts().find(d => d.id === id);
  }

  addCollectionLog(debtId: string, log: Omit<CollectionLog, 'id'>) {
    const newLog: CollectionLog = { ...log, id: crypto.randomUUID() };
    this.debts.update(debts =>
      debts.map(debt =>
        debt.id === debtId
          ? { ...debt, collectionLogs: [...debt.collectionLogs, newLog] }
          : debt
      )
    );
    this.saveToStorage();
    return newLog;
  }
  
  addNegotiationLog(debtId: string, log: Omit<NegotiationLog, 'id'>) {
    const newLog: NegotiationLog = { ...log, id: crypto.randomUUID() };
    this.debts.update(debts =>
      debts.map(debt =>
        debt.id === debtId
          ? { ...debt, negotiationLogs: [...debt.negotiationLogs, newLog] }
          : debt
      )
    );
    this.saveToStorage();
  }

  updateDebtRisk(debtId: string, risk: 'Low' | 'Medium' | 'High', analysis: string) {
    this.debts.update(debts =>
      debts.map(debt =>
        debt.id === debtId
          ? { ...debt, litigationRisk: risk, riskAnalysis: analysis }
          : debt
      )
    );
    this.saveToStorage();
  }

  updateCollectionLogCompliance(debtId: string, logId: string, analysis: string) {
    this.debts.update(debts =>
      debts.map(debt => {
        if (debt.id === debtId) {
          const updatedLogs = debt.collectionLogs.map(log => 
            log.id === logId ? { ...log, complianceAnalysis: analysis } : log
          );
          return { ...debt, collectionLogs: updatedLogs };
        }
        return debt;
      })
    );
    this.saveToStorage();
  }
}
