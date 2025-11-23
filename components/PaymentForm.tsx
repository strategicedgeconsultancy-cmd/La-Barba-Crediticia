import React, { useState, useEffect } from 'react';
import { Loan, Client, Payment } from '../types';
import { Banknote, X, ArrowRight, AlertTriangle, Info, CreditCard, Smartphone, Check, Loader2 } from 'lucide-react';

interface PaymentFormProps {
  loan: Loan;
  client: Client;
  onSave: (loanId: string, amount: number, date: string, note: string, breakdown: Payment['breakdown']) => void;
  onCancel: () => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ loan, client, onSave, onCancel }) => {
  const [mode, setMode] = useState<'manual' | 'online'>('manual');
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState<string>('');
  
  // Payment Breakdown State
  const [penaltyDue, setPenaltyDue] = useState(0);
  const [interestDue, setInterestDue] = useState(0);
  const [principalDue, setPrincipalDue] = useState(0);

  // Gateway Simulation State
  const [processing, setProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Distribution Preview
  const [distribution, setDistribution] = useState({ penalty: 0, interest: 0, principal: 0, remaining: 0 });

  const currencySymbol = loan.currency === 'USD' ? '$' : 'C$';

  // 1. Calculate Status on Mount
  useEffect(() => {
    let schedule = loan.schedule;
    if (schedule.length === 0) {
      const monthlyRate = (loan.interestRate / 100) / 12;
      const payment = (monthlyRate * loan.amount) / (1 - Math.pow(1 + monthlyRate, -loan.termMonths));
      const start = new Date(loan.startDate);
      schedule = Array.from({ length: loan.termMonths }, (_, i) => {
         const d = new Date(start);
         d.setMonth(start.getMonth() + (i + 1));
         return {
           period: i + 1,
           initialBalance: 0, // Added mock value to satisfy AmortizationRow type
           payment,
           interest: payment * 0.2, // Approx
           principal: payment * 0.8, // Approx
           balance: 0,
           dueDate: d.toISOString().split('T')[0]
         };
      });
    }

    const today = new Date();
    const installmentsDue = schedule.filter(row => row.dueDate && new Date(row.dueDate) <= today);
    const totalExpected = installmentsDue.reduce((sum, row) => sum + row.payment, 0);
    
    const overdueAmount = Math.max(0, totalExpected - loan.totalPaid);
    const calculatedPenalty = overdueAmount > 0 ? overdueAmount * (loan.moratoriumRate / 100) : 0;
    
    const pendingBalance = loan.amount * (1 + loan.interestRate/100) - loan.totalPaid;
    const monthlyRate = (loan.interestRate / 100) / 12;
    const estimatedNextInterest = (pendingBalance * monthlyRate); 

    setPenaltyDue(calculatedPenalty);
    setInterestDue(estimatedNextInterest);
    setPrincipalDue(pendingBalance);

    if (amount === 0) {
        setAmount(Math.round(overdueAmount + calculatedPenalty + (loan.currency === 'USD' ? 10 : 100)));
    }
  }, [loan, amount]);

  // 2. Calculate Distribution whenever amount changes
  useEffect(() => {
    let remaining = amount;
    
    const payPenalty = Math.min(remaining, penaltyDue);
    remaining -= payPenalty;

    const payInterest = Math.min(remaining, interestDue);
    remaining -= payInterest;

    const payPrincipal = remaining; 
    
    setDistribution({
        penalty: payPenalty,
        interest: payInterest,
        principal: payPrincipal,
        remaining: 0
    });
  }, [amount, penaltyDue, interestDue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    onSave(loan.id, amount, date, note, {
        penalty: distribution.penalty,
        interest: distribution.interest,
        principal: distribution.principal
    });
  };

  const handleOnlinePayment = () => {
    if (amount <= 0) return;
    setProcessing(true);
    
    // Simulate Gateway API call
    setTimeout(() => {
      setProcessing(false);
      setPaymentSuccess(true);
      setTimeout(() => {
        onSave(loan.id, amount, new Date().toISOString().split('T')[0], `Pago Online (Tarjeta **** 4242)`, {
          penalty: distribution.penalty,
          interest: distribution.interest,
          principal: distribution.principal
        });
      }, 1500);
    }, 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 max-w-lg mx-auto animate-in fade-in zoom-in duration-200 overflow-hidden">
      <div className="bg-slate-900 p-6 text-white flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Banknote className="text-green-400"/> Procesar Pago
          </h2>
          <p className="text-slate-400 text-sm mt-1">{client.name}</p>
        </div>
        <button onClick={onCancel} className="text-slate-400 hover:text-white">
          <X size={24} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button 
          onClick={() => setMode('manual')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${mode === 'manual' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500 hover:bg-slate-50'}`}
        >
          Registro Manual
        </button>
        <button 
          onClick={() => setMode('online')}
          className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${mode === 'online' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500 hover:bg-slate-50'}`}
        >
          <CreditCard size={14}/> Pasarela de Pago
        </button>
      </div>

      <div className="p-6">
        {mode === 'online' && paymentSuccess ? (
          <div className="flex flex-col items-center justify-center py-10 text-center animate-in zoom-in">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
              <Check size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-900">¡Pago Exitoso!</h3>
            <p className="text-slate-500 mt-2">La transacción ha sido procesada y registrada.</p>
          </div>
        ) : (
          <>
            {penaltyDue > 0 && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="text-red-500 shrink-0" size={20} />
                <div>
                  <h4 className="font-bold text-red-700 text-sm">Préstamo con Mora</h4>
                  <p className="text-xs text-red-600 mt-1">
                    Se ha calculado un recargo automático de <strong>{currencySymbol}{penaltyDue.toFixed(2)}</strong> ({loan.moratoriumRate}%) sobre el monto vencido.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Monto a Pagar ({currencySymbol})</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{currencySymbol}</span>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    className="w-full pl-10 pr-4 py-3 text-2xl font-bold text-slate-800 rounded-lg border-slate-300 border focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    value={amount}
                    onChange={e => setAmount(Number(e.target.value))}
                    disabled={mode === 'online' && processing}
                  />
                </div>
              </div>

              {/* Distribution Waterfall Visualization */}
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 space-y-3">
                <h4 className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                    <Info size={12}/> Desglose del Pago (Automático)
                </h4>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-red-600 font-medium">1. Mora / Recargos</span>
                    <span className="font-mono">{currencySymbol}{distribution.penalty.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-indigo-600 font-medium">2. Intereses</span>
                    <span className="font-mono">{currencySymbol}{distribution.interest.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-t border-slate-200 pt-2">
                    <span className="text-green-600 font-medium">3. Abono a Capital</span>
                    <span className="font-mono font-bold">{currencySymbol}{distribution.principal.toFixed(2)}</span>
                </div>
              </div>

              {mode === 'manual' ? (
                <>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de Recepción</label>
                      <input
                        type="date"
                        required
                        className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Nota (Opcional)</label>
                      <input
                        type="text"
                        className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                        placeholder="Referencia, método de pago..."
                        value={note}
                        onChange={e => setNote(e.target.value)}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 text-white py-3.5 rounded-lg font-bold text-lg hover:bg-indigo-700 shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 mt-4"
                  >
                    Confirmar Aplicación <ArrowRight size={20} />
                  </button>
                </>
              ) : (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-center space-y-4">
                   <p className="text-sm text-slate-600">Simulación de pasarela de pago segura (Stripe/PayPal).</p>
                   <div className="flex justify-center gap-2 text-slate-400">
                     <CreditCard size={24}/>
                     <Smartphone size={24}/>
                   </div>
                   <button
                    type="button"
                    onClick={handleOnlinePayment}
                    disabled={processing}
                    className="w-full bg-slate-900 text-white py-3.5 rounded-lg font-bold text-lg hover:bg-slate-800 shadow-lg transition-all flex items-center justify-center gap-2 mt-4"
                  >
                    {processing ? <Loader2 className="animate-spin" /> : 'Pagar con Tarjeta'}
                  </button>
                </div>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentForm;