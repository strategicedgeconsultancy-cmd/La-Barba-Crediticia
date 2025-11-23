
import React, { useState, useEffect } from 'react';
import { Loan, Payment } from '../types';
import { Save, X, RefreshCcw } from 'lucide-react';

interface PaymentEditorProps {
  payment: Payment;
  loan: Loan;
  onSave: (paymentId: string, updatedPayment: Partial<Payment>) => void;
  onCancel: () => void;
}

const PaymentEditor: React.FC<PaymentEditorProps> = ({ payment, loan, onSave, onCancel }) => {
  const [amount, setAmount] = useState(payment.amount);
  const [date, setDate] = useState(payment.date);
  const [note, setNote] = useState(payment.note || '');
  
  // Breakdown
  const [principal, setPrincipal] = useState(payment.breakdown?.principal || 0);
  const [interest, setInterest] = useState(payment.breakdown?.interest || 0);
  const [penalty, setPenalty] = useState(payment.breakdown?.penalty || 0);

  const currencySymbol = loan.currency === 'USD' ? '$' : 'C$';

  // Auto-distribute if total amount changes significantly from sum of parts
  useEffect(() => {
    const totalParts = principal + interest + penalty;
    if (Math.abs(amount - totalParts) > 1) {
        // Simple redistribution suggestion logic could go here, 
        // but for edit mode, we generally trust manual entry or force manual check.
        // For now, we leave it to user to balance.
    }
  }, [amount, principal, interest, penalty]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Math.abs(amount - (principal + interest + penalty)) > 0.5) {
        if (!window.confirm("La suma del desglose (Capital + Interés + Mora) no coincide exactamente con el Monto Total. ¿Guardar de todas formas?")) {
            return;
        }
    }
    
    onSave(payment.id, {
        amount,
        date,
        note,
        breakdown: { principal, interest, penalty }
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold flex items-center gap-2">
             <RefreshCcw size={18} className="text-amber-400"/> Modificar Pago (Admin)
          </h3>
          <button onClick={onCancel} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-800 mb-2">
            <strong>Advertencia:</strong> Modificar un pago afectará los saldos históricos y el estado del préstamo. Esta acción quedará registrada en auditoría.
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Fecha</label>
                <input 
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border border-slate-300 rounded p-2 focus:ring-2 focus:ring-amber-500"
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Monto Total ({currencySymbol})</label>
                <input 
                  type="number"
                  required
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded p-2 font-bold text-slate-800 focus:ring-2 focus:ring-amber-500"
                />
             </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-2">
              <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">Desglose del Pago</label>
              <div className="grid grid-cols-3 gap-3">
                 <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Capital</label>
                    <input 
                      type="number" step="0.01"
                      value={principal}
                      onChange={(e) => setPrincipal(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded p-1.5 text-sm"
                    />
                 </div>
                 <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Interés</label>
                    <input 
                      type="number" step="0.01"
                      value={interest}
                      onChange={(e) => setInterest(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded p-1.5 text-sm"
                    />
                 </div>
                 <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Mora</label>
                    <input 
                      type="number" step="0.01"
                      value={penalty}
                      onChange={(e) => setPenalty(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded p-1.5 text-sm"
                    />
                 </div>
              </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-600 mb-1">Nota / Referencia</label>
             <input 
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border border-slate-300 rounded p-2 focus:ring-2 focus:ring-amber-500"
             />
          </div>

          <div className="flex gap-3 justify-end pt-4">
             <button type="button" onClick={onCancel} className="px-4 py-2 text-slate-600 hover:bg-slate-50 border rounded">Cancelar</button>
             <button type="submit" className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded font-medium flex items-center gap-2">
                <Save size={16}/> Guardar Cambios
             </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentEditor;
