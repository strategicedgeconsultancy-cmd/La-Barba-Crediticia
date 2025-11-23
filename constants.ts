
import { Client, Loan, LoanStatus, ContractTemplate, ClientCategory } from './types';

export const MOCK_CATEGORIES: ClientCategory[] = [
  { id: 'cat1', name: 'VIP', color: 'bg-amber-100 text-amber-800 border-amber-200', description: 'Clientes preferenciales con historial excelente' },
  { id: 'cat2', name: 'Nuevo', color: 'bg-blue-100 text-blue-800 border-blue-200', description: 'Clientes con primer préstamo' },
  { id: 'cat3', name: 'Riesgoso', color: 'bg-red-100 text-red-800 border-red-200', description: 'Historial de pagos atrasados' },
  { id: 'cat4', name: 'Estándar', color: 'bg-slate-100 text-slate-800 border-slate-200', description: 'Cliente regular' },
];

export const MOCK_CLIENTS: Client[] = [
  {
    id: 'c1',
    name: 'Roberto Gómez',
    email: 'roberto@example.com',
    phone: '+505 8888 1234',
    address: 'Barrio Monseñor Lezcano, Managua',
    income: 15000,
    creditScore: 720,
    categoryId: 'cat1',
    documentType: 'Cédula',
    documentId: '001-201085-0000A',
    creditAnalysisHistory: []
  },
  {
    id: 'c2',
    name: 'Ana Martínez',
    email: 'ana.mtz@example.com',
    phone: '+505 8999 4321',
    address: 'Carretera a Masaya km 10',
    income: 800, // USD
    creditScore: 650,
    categoryId: 'cat2',
    documentType: 'Cédula',
    documentId: '001-150590-0001B',
    creditAnalysisHistory: []
  },
  {
    id: 'c3',
    name: 'Carlos López',
    email: 'carlos.lopez@example.com',
    phone: '+505 8777 5555',
    address: 'Bello Horizonte, Casa 50',
    income: 25000,
    creditScore: 800,
    categoryId: 'cat4',
    documentType: 'Pasaporte',
    documentId: 'A12345678',
    creditAnalysisHistory: []
  }
];

export const MOCK_LOANS: Loan[] = [
  {
    id: 'l1',
    clientId: 'c1',
    amount: 50000,
    currency: 'NIO',
    exchangeRate: 1,
    interestRate: 15,
    moratoriumRate: 5,
    termMonths: 12,
    startDate: '2023-10-01',
    status: LoanStatus.ACTIVE,
    schedule: [], // Simplified for mock, normally generated
    totalPaid: 15000,
    purpose: 'Remodelación de pulpería',
    payments: [
      { 
        id: 'p1', 
        loanId: 'l1', 
        amount: 5000, 
        date: '2023-11-01', 
        note: 'Pago inicial',
        breakdown: { principal: 4000, interest: 1000, penalty: 0 }
      },
      { 
        id: 'p2', 
        loanId: 'l1', 
        amount: 5000, 
        date: '2023-12-01', 
        note: 'Mensualidad',
        breakdown: { principal: 4200, interest: 800, penalty: 0 }
      },
      { 
        id: 'p3', 
        loanId: 'l1', 
        amount: 5000, 
        date: '2024-01-01', 
        note: 'Mensualidad',
        breakdown: { principal: 4300, interest: 700, penalty: 0 }
      }
    ],
    aiRiskAnalysis: {
      riskLevel: 'Bajo',
      explanation: 'El cliente tiene un negocio estable en zona concurrida.',
      score: 85
    }
  },
  {
    id: 'l2',
    clientId: 'c2',
    amount: 1000, // USD
    currency: 'USD',
    exchangeRate: 36.62,
    interestRate: 20,
    moratoriumRate: 10,
    termMonths: 6,
    startDate: '2023-11-15',
    status: LoanStatus.OVERDUE,
    schedule: [],
    totalPaid: 200,
    purpose: 'Compra de mercadería',
    payments: [
      { 
        id: 'p4', 
        loanId: 'l2', 
        amount: 200, 
        date: '2023-12-15', 
        note: 'Pago parcial USD',
        breakdown: { principal: 150, interest: 50, penalty: 0 }
      }
    ]
  }
];

export const DEFAULT_CONTRACT_TEMPLATE: ContractTemplate = {
  companyName: "LA BARBA CREDITICIA",
  companyAddress: "Dirección: Managua, Nicaragua | Tel: +505 2222-0000",
  documentTitle: "CONTRATO DE PRÉSTAMO Y PAGARÉ",
  bodyContent: `YO, {CLIENT_NAME}, mayor de edad, con documento de identidad ID: {CLIENT_ID}, y domicilio en {CLIENT_ADDRESS}, por medio del presente documento DECLARO Y ACEPTO deber y pagar a la orden de {COMPANY_NAME}, la suma principal de {AMOUNT} ({CURRENCY}), más los intereses pactados.

CONDICIONES DEL CRÉDITO:
1. MONTO PRINCIPAL: {AMOUNT}
2. TASA DE INTERÉS: {INTEREST_RATE}% Anual
3. PLAZO: {TERM} Meses
4. FECHA DE INICIO: {START_DATE}
5. MONTO TOTAL A PAGAR (ESTIMADO): {TOTAL_PAYMENT}

Por falta de pago de una o más cuotas de amortización en las fechas convenidas, el deudor incurrirá en mora automáticamente sin necesidad de requerimiento judicial o extrajudicial, devengando un interés moratorio del {MORATORIUM_RATE}% sobre el saldo vencido.

ACEPTACIÓN:
El deudor renuncia a su domicilio y se somete a la jurisdicción de los tribunales de Managua, Nicaragua.`,
  footerContent: "Documento generado por Sistema La Barba Crediticia. Válido solo con firmas originales."
};
