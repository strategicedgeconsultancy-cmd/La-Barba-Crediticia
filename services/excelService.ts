import { read, utils } from 'xlsx';
import { Client, Loan, LoanStatus, AmortizationRow } from '../types';

// Helper to calculate schedule for imported loans
const generateSchedule = (amount: number, rate: number, term: number, startDateStr: string): AmortizationRow[] => {
    const monthlyRate = (rate / 100) / 12;
    const payment = (monthlyRate * amount) / (1 - Math.pow(1 + monthlyRate, -term));
    
    let balance = amount;
    const schedule: AmortizationRow[] = [];
    const start = new Date(startDateStr);

    for (let i = 1; i <= term; i++) {
        const initialBalance = balance;
        const interest = initialBalance * monthlyRate;
        const principal = payment - interest;
        balance -= principal;
        if (balance < 0) balance = 0;

        const dueDate = new Date(start);
        dueDate.setMonth(start.getMonth() + i);

        schedule.push({
            period: i,
            dueDate: dueDate.toISOString().split('T')[0],
            initialBalance: initialBalance,
            payment: payment,
            interest: interest,
            principal: principal,
            balance: balance
        });
    }
    return schedule;
};

export const parseClientsExcel = async (file: File): Promise<Client[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const json = utils.sheet_to_json(sheet);

                const clients: Client[] = json.map((row: any) => ({
                    id: row.ID || Date.now().toString() + Math.random().toString(36).substr(2, 5),
                    name: row.Nombre,
                    email: row.Email || '',
                    phone: row.Telefono || '',
                    address: row.Direccion || '',
                    income: Number(row.Ingresos) || 0,
                    creditScore: Number(row.Score) || 0,
                    documentId: row.Documento_ID || '',
                    documentType: row.Tipo_Documento || 'Cédula',
                    categoryId: '', // Default empty
                    creditAnalysisHistory: []
                }));

                resolve(clients);
            } catch (err) {
                reject(err);
            }
        };
        reader.readAsBinaryString(file);
    });
};

export const parseLoansExcel = async (file: File): Promise<Loan[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const json = utils.sheet_to_json(sheet);

                const loans: Loan[] = json.map((row: any) => {
                    const amount = Number(row.Monto) || 0;
                    const rate = Number(row.Tasa_Interes) || 0;
                    const term = Number(row.Plazo_Meses) || 12;
                    const startDate = row.Fecha_Inicio || new Date().toISOString().split('T')[0];
                    const currency = row.Moneda === '$' || row.Moneda === 'USD' ? 'USD' : 'NIO';

                    // Automatically generate the schedule so the loan is valid in the system
                    const schedule = generateSchedule(amount, rate, term, startDate);

                    return {
                        id: row.ID_Prestamo || Date.now().toString() + Math.random().toString(36).substr(2, 5),
                        clientId: row.ID_Cliente, // Must match existing client ID
                        amount: amount,
                        currency: currency,
                        exchangeRate: Number(row.Tasa_Cambio) || (currency === 'USD' ? 36.62 : 1),
                        interestRate: rate,
                        moratoriumRate: Number(row.Tasa_Mora) || 5,
                        termMonths: term,
                        startDate: startDate,
                        status: LoanStatus.ACTIVE, // Default to active
                        purpose: row.Proposito || 'Importado desde Excel',
                        schedule: schedule,
                        totalPaid: 0,
                        payments: []
                    };
                });

                resolve(loans);
            } catch (err) {
                reject(err);
            }
        };
        reader.readAsBinaryString(file);
    });
};