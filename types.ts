
export enum LoanStatus {
  ACTIVE = 'Activo',
  PAID = 'Pagado',
  OVERDUE = 'Vencido',
  PENDING = 'Pendiente'
}

export type Currency = 'NIO' | 'USD';

export type PaymentMethod = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'PASARELA_ONLINE';

// --- Security & Auth Types ---
export type UserRole = 'ADMIN' | 'MANAGER' | 'COLLECTOR';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string; // Only for mock management
  isActive: boolean; // For enabling/disabling access
  lastLogin?: string;
  avatar?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  ip?: string;
}

export interface ClientCategory {
  id: string;
  name: string;
  color: string; // Tailwind color class or hex
  description?: string;
}

export interface CreditAnalysisLog {
  id: string;
  date: string;
  score: number;
  riskLevel: 'Bajo' | 'Medio' | 'Alto' | 'Crítico';
  maxApprovedAmount: number;
  probabilityOfDefault: number;
  performedBy: string; // User name
  monthlyExpensesInput: number;
  // Decision fields
  decision?: 'APPROVED' | 'REJECTED' | 'PENDING';
  decisionDate?: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  income: number; // Monthly income
  creditScore?: number; // Simulated score
  categoryId?: string;
  // Identity fields
  documentType?: 'Cédula' | 'Pasaporte' | 'Residencia' | 'Otro';
  documentId?: string;
  creditAnalysisHistory?: CreditAnalysisLog[];
}

export interface Payment {
  id: string;
  loanId: string;
  date: string;
  amount: number;
  note?: string;
  method?: PaymentMethod;
  // New fields for advanced breakdown
  breakdown?: {
    principal: number;
    interest: number;
    penalty: number; // Moratorium interest
  }
}

export interface AmortizationRow {
  period: number;
  dueDate?: string; // Added due date tracking
  initialBalance: number; // New field for detailed view
  payment: number;
  interest: number;
  principal: number;
  balance: number;
}

export interface Loan {
  id: string;
  clientId: string;
  amount: number;
  currency: Currency;
  exchangeRate: number; // Conversion rate to Cordobas at time of loan
  interestRate: number; // Annual %
  moratoriumRate: number; // Penalty rate % (e.g., 5% of overdue amount)
  termMonths: number;
  startDate: string;
  status: LoanStatus;
  schedule: AmortizationRow[];
  totalPaid: number;
  purpose: string;
  payments: Payment[]; 
  aiRiskAnalysis?: {
    riskLevel: 'Bajo' | 'Medio' | 'Alto';
    explanation: string;
    score: number;
  };
}

export interface CreditAnalysisResult {
  score: number;
  riskLevel: 'Bajo' | 'Medio' | 'Alto' | 'Crítico';
  maxApprovedAmount: number;
  probabilityOfDefault: number;
  recommendations: string[];
  analysisDate: string;
}

export interface ContractTemplate {
  companyName: string;
  companyAddress: string;
  documentTitle: string;
  bodyContent: string; // Contains placeholders like {CLIENT_NAME}
  footerContent: string;
}

export type ViewState = 
  | 'login'
  | 'dashboard' 
  | 'clients' 
  | 'client-form' 
  | 'client-history'
  | 'loans' 
  | 'new-loan'
  | 'register-payment'
  | 'edit-payment'
  | 'reports'
  | 'risk-analysis'
  | 'security'
  | 'contract-config'
  | 'profile-settings'
  | 'categories';
