
import React from 'react';
import { Client, Loan, LoanStatus, User, Payment } from '../types';
import { ArrowLeft, Mail, Phone, MapPin, DollarSign, Calendar, Edit2, ShieldCheck, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface ClientHistoryProps {
  client: Client;
  loans: Loan[];
  currentUser: User;
  onBack: () => void;
  onEditPayment: (loan: Loan, payment: Payment) => void;
}

const ClientHistory: React.FC<ClientHistoryProps> = ({ client, loans, currentUser, onBack, onEditPayment }) => {
  const clientLoans = loans.filter(l => l.clientId === client.id);
  const totalBorrowed = clientLoans.reduce((acc, l) => acc + l.amount, 0);
  const totalPaid = clientLoans.reduce((acc, l) => acc + l.totalPaid, 0);
  
  // RBAC for Risk History
  const canViewRiskHistory = ['ADMIN', 'MANAGER'].includes(currentUser.role);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-10">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft size={18} />
        Volver a Clientes
      </button>

      {/* Header Info */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{client.name}</h2>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1"><Mail size={14}/> {client.email}</span>
              <span className="flex items-center gap-1"><Phone size={14}/> {client.phone}</span>
              <span className="flex items-center gap-1"><MapPin size={14}/> {client.address}</span>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-indigo-50 p-4 rounded-lg text-center min-w-[120px]">
              <p className="text-xs text-indigo-500 font-semibold uppercase">Préstamos</p>
              <p className="text-xl font-bold text-indigo-700">{clientLoans.length}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg text-center min-w-[120px]">
              <p className="text-xs text-green-500 font-semibold uppercase">Pagado Total</p>
              <p className="text-xl font-bold text-green-700">${totalPaid.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Loans */}
      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
        <DollarSign className="text-indigo-500" />
        Historial de Préstamos
      </h3>
      
      <div className="space-y-4">
        {clientLoans.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-lg border border-slate-200 text-slate-500">
            Este cliente no tiene historial de préstamos.
          </div>
        ) : (
          clientLoans.map(loan => (
            <div key={loan.id} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <div>
                   <span className={`text-xs font-bold px-2 py-1 rounded-md uppercase ${
                     loan.status === LoanStatus.ACTIVE ? 'bg-green-100 text-green-700' :
                     loan.status === LoanStatus.OVERDUE ? 'bg-red-100 text-red-700' :
                     'bg-indigo-100 text-indigo-700'
                   }`}>
                     {loan.status}
                   </span>
                   <span className="ml-3 text-sm text-slate-500 font-mono">#{loan.id}</span>
                </div>
                <div className="text-sm font-medium text-slate-700">
                  {loan.termMonths} meses al {loan.interestRate}%
                </div>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-slate-500">Monto Original</p>
                    <p className="font-semibold">${loan.amount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Fecha Inicio</p>
                    <p className="font-semibold">{loan.startDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Total Pagado</p>
                    <p className="font-semibold text-green-600">${loan.totalPaid.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Deuda Restante Estimada</p>
                    <p className="font-semibold text-slate-800">
                       ${((loan.amount * (1 + loan.interestRate/100)) - loan.totalPaid).toLocaleString()}
                    </p>
                  </div>
                </div>

                {loan.payments && loan.payments.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Últimos Pagos</p>
                    <div className="space-y-2">
                      {loan.payments.slice().reverse().map(payment => (
                        <div key={payment.id} className="flex justify-between items-center text-sm bg-slate-50 p-2 rounded hover:bg-slate-100 group">
                          <span className="flex items-center gap-2 text-slate-600">
                            <Calendar size={14} /> {payment.date}
                          </span>
                          <div className="flex items-center gap-4">
                             <span className="font-medium text-green-700">+ ${payment.amount.toLocaleString()}</span>
                             {currentUser.role === 'ADMIN' && (
                               <button 
                                 onClick={() => onEditPayment(loan, payment)}
                                 className="text-slate-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                 title="Modificar Pago (Admin)"
                               >
                                 <Edit2 size={14} />
                               </button>
                             )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Historical Risk Analysis - Protected View */}
      {canViewRiskHistory && (
        <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <ShieldCheck className="text-amber-500" />
                    Historial de Riesgo Crediticio
                </h3>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded border border-slate-200 uppercase font-bold">
                    Acceso Restringido: {currentUser.role}
                </span>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-3">Fecha</th>
                                <th className="px-6 py-3">Analista</th>
                                <th className="px-6 py-3">Score</th>
                                <th className="px-6 py-3">Riesgo</th>
                                <th className="px-6 py-3">Cupo Sugerido</th>
                                <th className="px-6 py-3">Prob. Impago</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(!client.creditAnalysisHistory || client.creditAnalysisHistory.length === 0) ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">
                                        No se han realizado consultas de riesgo para este cliente.
                                    </td>
                                </tr>
                            ) : (
                                [...client.creditAnalysisHistory].reverse().map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50">
                                        <td className="px-6 py-3 text-sm text-slate-600 flex items-center gap-2">
                                            <Clock size={14} className="text-slate-400"/>
                                            {new Date(log.date).toLocaleDateString('es-NI')}
                                        </td>
                                        <td className="px-6 py-3 text-sm font-medium text-slate-800">
                                            {log.performedBy}
                                        </td>
                                        <td className="px-6 py-3 font-bold text-slate-700">
                                            {log.score}/100
                                        </td>
                                        <td className="px-6 py-3">
                                            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border w-fit ${
                                                log.riskLevel === 'Bajo' ? 'bg-green-100 text-green-700 border-green-200' :
                                                log.riskLevel === 'Medio' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                                'bg-red-100 text-red-700 border-red-200'
                                            }`}>
                                                {log.riskLevel === 'Bajo' ? <CheckCircle size={10}/> : <AlertTriangle size={10}/>}
                                                {log.riskLevel}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-sm text-slate-600">
                                            ${log.maxApprovedAmount.toLocaleString()}
                                        </td>
                                        <td className="px-6 py-3 text-sm text-slate-600">
                                            {log.probabilityOfDefault}%
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default ClientHistory;
