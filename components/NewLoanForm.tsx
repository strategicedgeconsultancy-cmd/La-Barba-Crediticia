
import React, { useState, useEffect } from 'react';
import { Client, Loan, LoanStatus, AmortizationRow, Currency } from '../types';
import { analyzeLoanRisk } from '../services/geminiService';
import { Calculator, Loader2, Sparkles, CheckCircle, AlertTriangle, RefreshCcw } from 'lucide-react';

interface NewLoanFormProps {
  clients: Client[];
  onSave: (loan: Loan) => void;
  onCancel: () => void;
}

const NewLoanForm: React.FC<NewLoanFormProps> = ({ clients, onSave, onCancel }) => {
  const [clientId, setClientId] = useState<string>('');
  const [amount, setAmount] = useState<number>(1000);
  const [currency, setCurrency] = useState<Currency>('NIO');
  const [exchangeRate, setExchangeRate] = useState<number>(36.62); // Default mock rate
  
  const [interestRate, setInterestRate] = useState<number>(10);
  const [moratoriumRate, setMoratoriumRate] = useState<number>(5);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [purpose, setPurpose] = useState<string>('');
  
  const [schedule, setSchedule] = useState<AmortizationRow[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [riskAnalysis, setRiskAnalysis] = useState<Loan['aiRiskAnalysis'] | null>(null);

  // Calculate Amortization (French System)
  const calculateSchedule = () => {
    if (amount <= 0 || interestRate < 0 || termMonths <= 0) return;

    const monthlyRate = (interestRate / 100) / 12;
    // Formula: P = (r * PV) / (1 - (1 + r)^-n)
    const payment = (monthlyRate * amount) / (1 - Math.pow(1 + monthlyRate, -termMonths));

    let balance = amount;
    const newSchedule: AmortizationRow[] = [];
    
    const start = new Date(startDate);

    for (let i = 1; i <= termMonths; i++) {
      const initialBalance = balance;
      const interest = initialBalance * monthlyRate;
      const principal = payment - interest;
      balance -= principal;

      if (balance < 0) balance = 0; // Floating point correction

      // Calculate approximate due date (1 month forward)
      const dueDate = new Date(start);
      dueDate.setMonth(start.getMonth() + i);

      newSchedule.push({
        period: i,
        dueDate: dueDate.toISOString().split('T')[0],
        initialBalance: initialBalance,
        payment: payment,
        interest: interest,
        principal: principal,
        balance: balance
      });
    }
    setSchedule(newSchedule);
  };

  useEffect(() => {
    calculateSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, interestRate, termMonths, startDate]);

  const handleAIAnalysis = async () => {
    const selectedClient = clients.find(c => c.id === clientId);
    if (!selectedClient) {
      alert("Por favor seleccione un cliente primero.");
      return;
    }
    
    setAnalyzing(true);
    setRiskAnalysis(null);
    
    try {
      // Analyze risk converting to common context if needed, passing currency
      const analysisAmount = currency === 'USD' ? amount * exchangeRate : amount;
      const analysis = await analyzeLoanRisk(analysisAmount, termMonths, interestRate, purpose, selectedClient);
      setRiskAnalysis(analysis);
    } catch (error) {
      console.error(error);
      alert("Error al conectar con el servicio de IA.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;

    const newLoan: Loan = {
      id: Date.now().toString(),
      clientId,
      amount,
      currency,
      exchangeRate,
      interestRate,
      moratoriumRate,
      termMonths,
      startDate,
      status: LoanStatus.ACTIVE,
      schedule,
      totalPaid: 0,
      purpose,
      payments: [],
      aiRiskAnalysis: riskAnalysis || undefined
    };

    onSave(newLoan);
  };

  const totalPayment = schedule.reduce((acc, row) => acc + row.payment, 0);
  const totalInterest = schedule.reduce((acc, row) => acc + row.interest, 0);

  const currencySymbol = currency === 'USD' ? '$' : 'C$';

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 p-6 border-b border-slate-200 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Crear Nuevo Préstamo</h2>
          <p className="text-sm text-slate-500">Calculadora de amortización multi-divisa</p>
        </div>
        <button 
          onClick={handleAIAnalysis}
          disabled={!clientId || analyzing}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
            analyzing 
              ? 'bg-indigo-100 text-indigo-400 cursor-wait' 
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg'
          }`}
        >
          {analyzing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {analyzing ? 'Analizando...' : 'Analizar Riesgo (IA)'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Left Side: Form */}
        <div className="lg:col-span-5 p-6 border-r border-slate-200">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cliente</label>
              <select 
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                <option value="">Seleccionar Cliente...</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} - (Ingresos: ${c.income})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Moneda</label>
                <div className="flex bg-slate-100 rounded-lg p-1 border border-slate-300">
                  <button
                    type="button"
                    onClick={() => setCurrency('NIO')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${currency === 'NIO' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500'}`}
                  >
                    C$ (NIO)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${currency === 'USD' ? 'bg-white shadow-sm text-green-700' : 'text-slate-500'}`}
                  >
                    $ (USD)
                  </button>
                </div>
              </div>
              
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                    Tasa de Cambio <RefreshCcw size={12} className="text-slate-400"/>
                  </label>
                  <input 
                    type="number" 
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(Number(e.target.value))}
                    className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                    step="0.01"
                    disabled={currency === 'NIO'} // Disable if local currency
                  />
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Monto ({currencySymbol})</label>
                <input 
                  type="number" 
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                  min="20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Inicio</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Interés Anual (%)</label>
                <input 
                  type="number" 
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                  step="0.1"
                />
              </div>
              <div>
                 <label className="block text-xs font-medium text-slate-700 mb-1">Plazo (Meses)</label>
                <input 
                  type="number" 
                  value={termMonths}
                  onChange={(e) => setTermMonths(Number(e.target.value))}
                  className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-red-600 mb-1">Tasa Mora (%)</label>
                <input 
                  type="number" 
                  value={moratoriumRate}
                  onChange={(e) => setMoratoriumRate(Number(e.target.value))}
                  className="w-full rounded-lg border-red-200 border bg-red-50 p-2.5 focus:ring-2 focus:ring-red-500"
                  step="0.1"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Propósito del Préstamo</label>
              <textarea 
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                rows={2}
                placeholder="Ej. Compra de vehículo, remodelación..."
              />
            </div>

            {riskAnalysis && (
              <div className={`p-4 rounded-lg border ${
                riskAnalysis.riskLevel === 'Bajo' ? 'bg-green-50 border-green-200' :
                riskAnalysis.riskLevel === 'Medio' ? 'bg-yellow-50 border-yellow-200' :
                'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold flex items-center gap-2">
                    {riskAnalysis.riskLevel === 'Bajo' ? <CheckCircle className="text-green-600" size={18} /> : <AlertTriangle className="text-orange-500" size={18} />}
                    Riesgo Detectado: {riskAnalysis.riskLevel}
                  </h4>
                  <span className="font-bold text-sm bg-white px-2 py-0.5 rounded shadow-sm">Score: {riskAnalysis.score}/100</span>
                </div>
                <p className="text-sm text-slate-700">{riskAnalysis.explanation}</p>
              </div>
            )}

            <div className="pt-4 flex gap-3">
              <button 
                type="submit" 
                className="flex-1 bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors"
              >
                Crear Préstamo
              </button>
              <button 
                type="button" 
                onClick={onCancel}
                className="px-6 py-3 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Preview */}
        <div className="lg:col-span-7 bg-slate-50 p-6 flex flex-col h-full max-h-[800px]">
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 text-center">
              <p className="text-xs text-slate-500 uppercase font-semibold">Cuota Mensual</p>
              <p className="text-xl font-bold text-indigo-600">
                {currencySymbol}{schedule[0]?.payment.toFixed(2)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 text-center">
              <p className="text-xs text-slate-500 uppercase font-semibold">Interés Total</p>
              <p className="text-xl font-bold text-slate-700">
                {currencySymbol}{totalInterest.toFixed(2)}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 text-center">
              <p className="text-xs text-slate-500 uppercase font-semibold">Total a Pagar</p>
              <p className="text-xl font-bold text-slate-900">
                {currencySymbol}{totalPayment.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-lg border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-3 bg-slate-100 border-b border-slate-200 font-medium text-xs text-slate-500 grid grid-cols-7 uppercase tracking-wider">
              <div className="text-center">No.</div>
              <div className="text-center">Fecha</div>
              <div className="text-right">S. Inicial</div>
              <div className="text-right">Cuota</div>
              <div className="text-right">Interés</div>
              <div className="text-right">Capital</div>
              <div className="text-right pr-2">S. Final</div>
            </div>
            <div className="overflow-y-auto flex-1 p-0">
              {schedule.map((row) => (
                <div key={row.period} className="grid grid-cols-7 py-3 border-b border-slate-50 text-xs hover:bg-slate-50 transition-colors">
                  <div className="text-center font-medium text-slate-700">{row.period}</div>
                  <div className="text-center text-slate-500">{row.dueDate}</div>
                  <div className="text-right text-slate-600">{currencySymbol}{row.initialBalance.toFixed(2)}</div>
                  <div className="text-right text-slate-900 font-bold">{currencySymbol}{row.payment.toFixed(2)}</div>
                  <div className="text-right text-red-500">{currencySymbol}{row.interest.toFixed(2)}</div>
                  <div className="text-right text-green-600">{currencySymbol}{row.principal.toFixed(2)}</div>
                  <div className="text-right pr-4 font-medium text-slate-800">{currencySymbol}{row.balance.toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewLoanForm;
