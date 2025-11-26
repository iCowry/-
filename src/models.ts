
export interface Debt {
  id: string;
  creditor: string;
  totalAmount: number;
  remainingAmount: number;
  apr: number;
  minPayment: number;
  dueDate: number; // Day of the month
  type: 'Credit Card' | 'Personal Loan' | 'Mortgage' | 'Other';
  collectionLogs: CollectionLog[];
  negotiationLogs: NegotiationLog[];
  litigationRisk?: 'Low' | 'Medium' | 'High';
  riskAnalysis?: string;
}

export interface CollectionLog {
  id: string;
  date: string;
  method: 'Phone' | 'SMS' | 'In-Person' | 'Letter';
  collectorId?: string;
  summary: string;
  collectorAttitude: string;
  myResponse: string;
  complianceAnalysis?: string;
}

export interface NegotiationLog {
  id: string;
  date: string;
  representative?: string;
  myRequest: string;
  creditorResponse: string;
  outcome: string;
}