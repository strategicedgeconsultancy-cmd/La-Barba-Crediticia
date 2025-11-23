import React, { useState, useEffect, useRef } from 'react';
import { Loan, Client, LoanStatus } from '../types';
import { Search, Calendar, DollarSign, User, Banknote, X, FileText, Download, FileSpreadsheet, Upload, ChevronRight } from 'lucide-react';
import { generateAmortizationSchedulePDF } from '../services/pdfService';

interface LoanListProps {
  loans: Loan[];
  clients: Client[];
  initialFilter?: LoanStatus | 'ALL';
  onRegisterPayment: (loan: Loan) => void;
  onDownloadContract?: (loan: Loan) => void;
  onLogAction?: (action: string, detail: string) => void;
  onImport: (file: File) => void;
}

const LoanList: React.FC<LoanListProps> = ({ loans, clients, initialFilter = 'ALL', onRegisterPayment, onDownloadContract, onLogAction, onImport }) => {
  const [filterStatus, setFilterStatus] = useState<LoanStatus | 'ALL'>(initialFilter);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for Amortization Detail Modal
  const [viewingSchedule, setViewingSchedule] = useState<Loan | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update filter if prop changes (e.g. navigation from dashboard)
  useEffect(() => {
    setFilterStatus(initialFilter);
  }, [initialFilter]);

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'Desconocido';
  const getClient = (id: string) => clients.find(c => c.id === id);

  const getStatusColor = (status: LoanStatus) => {
    switch(status) {
      case LoanStatus.ACTIVE: return 'bg-green-100 text-green-700 border-green-200';
      case LoanStatus.OVERDUE: return 'bg-red-100 text-red-700 border-red-200';
      case LoanStatus.PAID: return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const filteredLoans = loans.filter(loan => {
    const matchesStatus = filterStatus === 'ALL' || loan.status === filterStatus;
    const clientName = getClientName(loan.clientId).toLowerCase();
    const matchesSearch = clientName.includes(searchTerm.toLowerCase()) || loan.id.includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  const formatMoney = (amount: number, currency: string) => {
     return new Intl.NumberFormat('es-NI', {
         style: 'currency',
         currency: currency === 'USD' ? 'USD' : 'NIO',
         minimumFractionDigits: 0
     }).format(amount);
  }

  const handleDownload = (loan: Loan, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent double click trigger
      if (onDownloadContract) {
          onDownloadContract(loan);
          if (onLogAction) onLogAction('CONTRACT_DOWNLOAD', `Descarga Contrato: Loan ${loan.id}`);
      } else {
          alert("Configuración de contratos no disponible.");
      }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if(window.confirm("Se importarán los préstamos. IMPORTANTE: La columna 'ID_Cliente' del Excel debe coincidir con los IDs de clientes existentes. Columnas requeridas: ID_Cliente, Monto, Tasa_Interes, Plazo_Meses, Fecha_Inicio")) {
           onImport(file);
        }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- Export Handlers for Schedule ---

  const handleExportSchedulePDF = () => {
      if (!viewingSchedule) return;
      const client = getClient(viewingSchedule.clientId);
      if (client) {
          generateAmortizationSchedulePDF(viewingSchedule, client);
          if (onLogAction) onLogAction('SCHEDULE_EXPORT_PDF', `Exportó Tabla Amortización: Loan ${viewingSchedule.id}`);
      }
  };

  const handleExportScheduleExcel = () => {
      if (!viewingSchedule) return;
      
      const clientName = getClientName(viewingSchedule.clientId);
      const rows = viewingSchedule.schedule.map(row => 
         `${row.period},${row.dueDate},${row.initialBalance.toFixed(2)},${row.payment.toFixed(2)},${row.interest.toFixed(2)},${row.principal.toFixed(2)},${row.balance.toFixed(2)}`
      );
      
      const header = ["No.,Fecha,Saldo Inicial,Cuota,Interes,Capital,Saldo Final"];
      const meta = [
        `REPORTE DE AMORTIZACION`,
        `Prestamo ID:,${viewingSchedule.id}`,
        `Cliente:,${clientName}`,
        `Monto:,${viewingSchedule.amount} ${viewingSchedule.currency}`,
        ""
      ];

      const csvContent = "data:text/csv;charset=utf-8," + meta.join("\n") + "\n" + header.concat(rows).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Amortizacion_${viewingSchedule.id}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (onLogAction) onLogAction('SCHEDULE_EXPORT_EXCEL', `Exportó Tabla Amortización CSV: Loan ${viewingSchedule.id}`);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-800">Cartera de Préstamos</h2>
            <div className="flex gap-2">
                <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por cliente o ID..." 
                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
                />
                </div>
                
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    className="hidden" 
                    accept=".xlsx,.csv" 
                 />
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white text-slate-700 border border-slate-300 px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap flex items-center gap-2"
                  >
                    <Upload size={16}/> Importar
                  </button>
            </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
            <button 
                onClick={() => setFilterStatus('ALL')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    filterStatus === 'ALL' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
            >
                Todos
            </button>
            <button 
                onClick={() => setFilterStatus(LoanStatus.ACTIVE)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    filterStatus === LoanStatus.ACTIVE ? 'bg-green-600 text-white border-green-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-green-50'
                }`}
            >
                Activos
            </button>
            <button 
                onClick={() => setFilterStatus(LoanStatus.OVERDUE)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    filterStatus === LoanStatus.OVERDUE ? 'bg-red-600 text-white border-red-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-red-50'
                }`}
            >
                Vencidos / Mora
            </button>
            <button 
                onClick={() => setFilterStatus(LoanStatus.PAID)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    filterStatus === LoanStatus.PAID ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-indigo-50'
                }`}
            >
                Pagados
            </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold tracking-wide">
              <th className="px-6 py-4">Cliente / ID</th>
              <th className="px-6 py-4">Monto Original</th>
              <th className="px-6 py-4">Tasa / Plazo</th>
              <th className="px-6 py-4">Progreso</th>
              <th className="px-6 py-4">Estado</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLoans.length === 0 ? (
                <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                        No se encontraron préstamos con este criterio.
                    </td>
                </tr>
            ) : (
                filteredLoans.map((loan) => {
                const totalToPay = loan.amount * (1 + (loan.interestRate/100));
                const progress = (loan.totalPaid / totalToPay) * 100;
                const formattedProgress = Math.min(progress, 100);

                return (
                    <tr 
                      key={loan.id} 
                      onDoubleClick={() => setViewingSchedule(loan)}
                      className="hover:bg-slate-50 transition-colors group cursor-pointer"
                      title="Doble click para ver tabla de amortización"
                    >
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                            <User size={18} />
                        </div>
                        <div>
                            <p className="font-medium text-slate-900">{getClientName(loan.clientId)}</p>
                            <p className="text-xs text-slate-500 font-mono">#{loan.id.slice(-6)}</p>
                        </div>
                        </div>
                    </td>
                    <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-700">{formatMoney(loan.amount, loan.currency)}</p>
                        <p className="text-xs text-slate-500">{loan.currency}</p>
                    </td>
                    <td className="px-6 py-4">
                        <p className="text-sm text-slate-700">{loan.interestRate}% Anual</p>
                        <p className="text-xs text-slate-500">{loan.termMonths} meses</p>
                    </td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-200 rounded-full h-1.5 w-24">
                            <div 
                                className={`h-1.5 rounded-full ${
                                    loan.status === LoanStatus.PAID ? 'bg-indigo-500' :
                                    loan.status === LoanStatus.OVERDUE ? 'bg-red-500' : 'bg-green-500'
                                }`} 
                                style={{ width: `${formattedProgress}%` }}
                            ></div>
                        </div>
                        <span className="text-xs font-bold text-slate-600">{formattedProgress.toFixed(0)}%</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">Pagado: {formatMoney(loan.totalPaid, loan.currency)}</p>
                    </td>
                    <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold border uppercase tracking-wider ${getStatusColor(loan.status)}`}>
                            {loan.status}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button 
                                onClick={(e) => handleDownload(loan, e)}
                                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-full transition-colors"
                                title="Descargar Contrato"
                            >
                                <FileText size={18} />
                            </button>
                            {loan.status !== LoanStatus.PAID && (
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onRegisterPayment(loan); }}
                                    className="flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors"
                                >
                                    <Banknote size={14}/> Pagar
                                </button>
                            )}
                        </div>
                    </td>
                    </tr>
                );
                })
            )}
          </tbody>
        </table>
      </div>

      {/* Amortization Schedule Modal */}
      {viewingSchedule && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in">
             <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-lg">Tabla de Amortización</h3>
                        <p className="text-xs text-slate-400">Préstamo #{viewingSchedule.id} - {getClientName(viewingSchedule.clientId)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                         <div className="flex gap-2">
                            <button 
                                onClick={handleExportScheduleExcel}
                                className="p-1.5 bg-slate-800 hover:bg-green-700 rounded text-white transition-colors"
                                title="Exportar CSV"
                            >
                                <FileSpreadsheet size={18} />
                            </button>
                            <button 
                                onClick={handleExportSchedulePDF}
                                className="p-1.5 bg-slate-800 hover:bg-red-600 rounded text-white transition-colors"
                                title="Exportar PDF"
                            >
                                <Download size={18} />
                            </button>
                         </div>
                         <button onClick={() => setViewingSchedule(null)} className="text-slate-400 hover:text-white">
                            <X size={24} />
                         </button>
                    </div>
                </div>
                
                <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-4 gap-4 text-center">
                    <div className="bg-white p-2 rounded border border-slate-200">
                        <p className="text-[10px] text-slate-500 uppercase">Monto</p>
                        <p className="font-bold text-slate-800">{formatMoney(viewingSchedule.amount, viewingSchedule.currency)}</p>
                    </div>
                     <div className="bg-white p-2 rounded border border-slate-200">
                        <p className="text-[10px] text-slate-500 uppercase">Tasa Anual</p>
                        <p className="font-bold text-slate-800">{viewingSchedule.interestRate}%</p>
                    </div>
                     <div className="bg-white p-2 rounded border border-slate-200">
                        <p className="text-[10px] text-slate-500 uppercase">Cuota Mensual</p>
                        <p className="font-bold text-indigo-600">{formatMoney(viewingSchedule.schedule[0]?.payment || 0, viewingSchedule.currency)}</p>
                    </div>
                     <div className="bg-white p-2 rounded border border-slate-200">
                        <p className="text-[10px] text-slate-500 uppercase">Total a Pagar</p>
                        <p className="font-bold text-slate-800">{formatMoney(viewingSchedule.schedule.reduce((acc, row) => acc + row.payment, 0), viewingSchedule.currency)}</p>
                    </div>
                </div>

                <div className="overflow-y-auto p-0 flex-1">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-100 text-xs uppercase text-slate-500 font-bold sticky top-0">
                            <tr>
                                <th className="px-4 py-3 text-center">No.</th>
                                <th className="px-4 py-3">Fecha Venc.</th>
                                <th className="px-4 py-3 text-right">Saldo Inicial</th>
                                <th className="px-4 py-3 text-right">Cuota</th>
                                <th className="px-4 py-3 text-right text-red-500">Interés</th>
                                <th className="px-4 py-3 text-right text-green-600">Capital</th>
                                <th className="px-4 py-3 text-right">Saldo Final</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {viewingSchedule.schedule.map((row) => (
                                <tr key={row.period} className="hover:bg-slate-50">
                                    <td className="px-4 py-2 text-center font-medium text-slate-600">{row.period}</td>
                                    <td className="px-4 py-2 text-slate-600">{row.dueDate}</td>
                                    <td className="px-4 py-2 text-right text-slate-500">{formatMoney(row.initialBalance, viewingSchedule.currency)}</td>
                                    <td className="px-4 py-2 text-right font-bold text-slate-800">{formatMoney(row.payment, viewingSchedule.currency)}</td>
                                    <td className="px-4 py-2 text-right text-red-500">{formatMoney(row.interest, viewingSchedule.currency)}</td>
                                    <td className="px-4 py-2 text-right text-green-600">{formatMoney(row.principal, viewingSchedule.currency)}</td>
                                    <td className="px-4 py-2 text-right font-medium text-indigo-600">{formatMoney(row.balance, viewingSchedule.currency)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
             </div>
        </div>
      )}
    </div>
  );
};

export default LoanList;