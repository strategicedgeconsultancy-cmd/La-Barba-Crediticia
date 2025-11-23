
import React, { useState, useMemo } from 'react';
import { Loan, Client, LoanStatus, Payment } from '../types';
import { 
  PieChart, Wallet, AlertTriangle, History, 
  TrendingUp, Download, ArrowUpRight,
  Calendar, User, FileSpreadsheet, Search, Filter, X, Info
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { generateClientsReport, generateLoansReport, generatePaymentsReport } from '../services/pdfService';

interface ReportsProps {
  loans: Loan[];
  clients: Client[];
  onLogAction: (action: string, detail: string) => void;
}

type ReportTab = 'financials' | 'active' | 'overdue' | 'payments';

const Reports: React.FC<ReportsProps> = ({ loans, clients, onLogAction }) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('financials');
  
  // --- Filter State ---
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterClientId, setFilterClientId] = useState('ALL');

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'Desconocido';

  // --- Filter Logic ---
  const filteredLoans = useMemo(() => {
    return loans.filter(loan => {
      const matchesClient = filterClientId === 'ALL' || loan.clientId === filterClientId;
      
      let matchesDate = true;
      if (filterStartDate || filterEndDate) {
        const loanDate = new Date(loan.startDate).getTime();
        const start = filterStartDate ? new Date(filterStartDate).getTime() : 0;
        const end = filterEndDate ? new Date(filterEndDate).getTime() : Infinity;
        matchesDate = loanDate >= start && loanDate <= end;
      }

      return matchesClient && matchesDate;
    });
  }, [loans, filterClientId, filterStartDate, filterEndDate]);

  const allPayments = useMemo(() => {
    return loans.flatMap(loan => 
      (loan.payments || []).map(payment => ({
        ...payment,
        clientId: loan.clientId,
        clientName: getClientName(loan.clientId),
        loanStatus: loan.status,
        currency: loan.currency
      }))
    ).filter(payment => {
        const matchesClient = filterClientId === 'ALL' || payment.clientId === filterClientId;
        
        let matchesDate = true;
        if (filterStartDate || filterEndDate) {
            const payDate = new Date(payment.date).getTime();
            const start = filterStartDate ? new Date(filterStartDate).getTime() : 0;
            const end = filterEndDate ? new Date(filterEndDate).getTime() : Infinity;
            matchesDate = payDate >= start && payDate <= end;
        }
        return matchesClient && matchesDate;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [loans, filterClientId, filterStartDate, filterEndDate, clients]);

  const calculateTotals = (currency: 'NIO' | 'USD') => {
    const currencyLoans = filteredLoans.filter(l => l.currency === currency);
    const principal = currencyLoans.reduce((acc, loan) => acc + loan.amount, 0);
    
    const currencyPayments = allPayments.filter(p => p.currency === currency);
    const collected = currencyPayments.reduce((acc, p) => acc + p.amount, 0);
    
    const interestCollected = currencyPayments.reduce((acc, p) => acc + (p.breakdown?.interest || 0), 0);
    const penaltiesCollected = currencyPayments.reduce((acc, p) => acc + (p.breakdown?.penalty || 0), 0);

    return { principal, collected, interestCollected, penaltiesCollected };
  };

  const totalsNIO = calculateTotals('NIO');
  const totalsUSD = calculateTotals('USD');

  const activeLoans = filteredLoans.filter(l => l.status === LoanStatus.ACTIVE);
  const overdueLoans = filteredLoans.filter(l => l.status === LoanStatus.OVERDUE);

  const getTableTotals = (data: any[], type: 'loan' | 'payment') => {
      const totals = {
          NIO: { amount: 0, balance: 0, paid: 0 },
          USD: { amount: 0, balance: 0, paid: 0 }
      };

      data.forEach(item => {
          const curr = item.currency as 'NIO' | 'USD';
          if (type === 'loan') {
              const l = item as Loan;
              const totalDue = l.amount * (1 + l.interestRate/100);
              totals[curr].amount += l.amount;
              totals[curr].paid += l.totalPaid;
              totals[curr].balance += (totalDue - l.totalPaid);
          } else {
              const p = item as Payment & { currency: string };
              totals[curr].amount += p.amount;
          }
      });
      return totals;
  };

  const formatTotalString = (nio: number, usd: number) => {
      return `C$ ${nio.toLocaleString('es-NI', {minimumFractionDigits: 2})}  |  $ ${usd.toLocaleString('es-NI', {minimumFractionDigits: 2})}`;
  };

  // --- Export Handlers with Logging ---
  const handleGeneratePDF = (type: string, data: any) => {
      if (type === 'clients') generateClientsReport(clients);
      if (type === 'loans') generateLoansReport(data, clients);
      if (type === 'payments') generatePaymentsReport(filteredLoans, clients);
      onLogAction('REPORT_DOWNLOAD', `Descarga de reporte PDF: ${type}`);
  };

  const handleExportExcel = (data: any[], filename: string) => {
      onLogAction('REPORT_DOWNLOAD', `Descarga de reporte Excel: ${filename}`);
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "\uFEFF"; 

      if (filename.includes('Prestamos')) {
        const header = ["ID,Cliente,Moneda,Monto Original,Interes %,Plazo,Pagado,Saldo Pendiente,Estado,Fecha Inicio"];
        const rows = data.map((l: Loan) => {
            const totalDue = l.amount * (1 + l.interestRate/100);
            const balance = totalDue - l.totalPaid;
            const clientName = getClientName(l.clientId).replace(/,/g, '');
            return `${l.id},"${clientName}",${l.currency},${l.amount},${l.interestRate},${l.termMonths},${l.totalPaid},${balance},${l.status},${l.startDate}`;
        });
        csvContent += header.concat(rows).join("\n");

        const t = getTableTotals(data, 'loan');
        csvContent += `\n,,TOTALES C$,${t.NIO.amount},,,${t.NIO.paid},${t.NIO.balance},,`;
        csvContent += `\n,,TOTALES $,${t.USD.amount},,,${t.USD.paid},${t.USD.balance},,`;

      } else {
        const header = ["Fecha,Cliente,Moneda,Monto,Capital,Interes,Mora,Nota,Estado Prestamo"];
        const rows = data.map((p: any) => {
            const clientName = p.clientName.replace(/,/g, '');
            const note = (p.note || '').replace(/,/g, ' ');
            return `${p.date},"${clientName}",${p.currency},${p.amount},${p.breakdown?.principal || 0},${p.breakdown?.interest || 0},${p.breakdown?.penalty || 0},"${note}",${p.loanStatus}`;
        });
        csvContent += header.concat(rows).join("\n");
        
        const t = getTableTotals(data, 'payment');
        csvContent += `\n,,TOTAL C$,${t.NIO.amount},,,,,,`;
        csvContent += `\n,,TOTAL $,${t.USD.amount},,,,,,`;
      }

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  // --- Components ---

  const TabButton = ({ id, label, icon: Icon }: { id: ReportTab, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium transition-colors ${
        activeTab === id 
          ? 'border-amber-600 text-amber-600 bg-amber-50/50' 
          : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Icon size={18} />
      {label}
    </button>
  );

  const FinancialCard = ({ title, nioValue, usdValue, icon: Icon, colorClass, tooltip }: any) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-visible">
      <div className="flex justify-between items-start mb-4">
         <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <div className="group relative">
                <Info size={14} className="text-slate-400 hover:text-indigo-500 transition-colors cursor-help" />
                <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                    {tooltip}
                </div>
            </div>
         </div>
         <div className={`p-2 rounded-lg ${colorClass} bg-opacity-10`}>
            <Icon size={20} className={colorClass.replace('bg-', 'text-')} />
         </div>
      </div>
      <div className="space-y-3">
         <div className="flex justify-between items-end border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-400">C$ (NIO)</span>
            <span className="text-xl font-bold text-slate-800">C${nioValue.toLocaleString('es-NI', {minimumFractionDigits: 2})}</span>
         </div>
         <div className="flex justify-between items-end">
            <span className="text-xs font-bold text-slate-400">$ (USD)</span>
            <span className="text-xl font-bold text-green-700">${usdValue.toLocaleString('es-NI', {minimumFractionDigits: 2})}</span>
         </div>
      </div>
    </div>
  );

  const FinancialsView = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-end">
          <button onClick={() => handleGeneratePDF('clients', null)} className="text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 border border-indigo-200">
              <Download size={14}/> Reporte de Clientes PDF
          </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <FinancialCard 
            title="Capital Colocado (Filtrado)" 
            nioValue={totalsNIO.principal} 
            usdValue={totalsUSD.principal}
            icon={ArrowUpRight}
            colorClass="text-blue-600"
            tooltip="Monto original total del dinero entregado en préstamos durante el periodo seleccionado."
        />
        <FinancialCard 
            title="Total Recaudado (Filtrado)" 
            nioValue={totalsNIO.collected} 
            usdValue={totalsUSD.collected}
            icon={Wallet}
            colorClass="text-green-600"
            tooltip="Suma total de dinero ingresado efectivamente en caja (incluye abonos a capital, intereses y moras)."
        />
        <FinancialCard 
            title="Intereses Ganados" 
            nioValue={totalsNIO.interestCollected} 
            usdValue={totalsUSD.interestCollected}
            icon={TrendingUp}
            colorClass="text-indigo-600"
            tooltip="Porción de lo recaudado que corresponde exclusivamente a la ganancia por intereses ordinarios."
        />
        <FinancialCard 
            title="Moras Cobradas" 
            nioValue={totalsNIO.penaltiesCollected} 
            usdValue={totalsUSD.penaltiesCollected}
            icon={AlertTriangle}
            colorClass="text-red-600"
            tooltip="Ingresos adicionales generados por el cobro de penalizaciones a clientes atrasados."
        />
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center text-slate-500 italic">
        <p className="text-sm">Nota: Los estados financieros reflejan únicamente las transacciones que coinciden con los filtros de fecha y cliente seleccionados arriba.</p>
      </div>
    </div>
  );

  const LoanTableView = ({ data, type }: { data: Loan[], type: 'active' | 'overdue' }) => {
    const totals = getTableTotals(data, 'loan');

    return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-300">
      <div className={`p-4 border-b border-slate-200 flex justify-between items-center ${
        type === 'overdue' ? 'bg-red-50' : 'bg-white'
      }`}>
        <div>
          <h3 className={`font-bold ${type === 'overdue' ? 'text-red-700' : 'text-slate-800'}`}>
            {type === 'active' ? `Préstamos Activos (${data.length})` : `Cartera Vencida (${data.length})`}
          </h3>
          <p className="text-xs text-slate-500">
             Resultados filtrados
          </p>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={() => handleExportExcel(data, `Reporte_Prestamos_${type}_${new Date().toISOString().slice(0,10)}`)}
                className="text-slate-600 hover:text-green-700 bg-white border border-slate-300 px-3 py-1.5 rounded-lg text-sm flex items-center gap-2"
            >
            <FileSpreadsheet size={14} /> Excel
            </button>
            <button 
                onClick={() => handleGeneratePDF('loans', data)}
                className="text-slate-600 hover:text-red-700 bg-white border border-slate-300 px-3 py-1.5 rounded-lg text-sm flex items-center gap-2"
            >
            <Download size={14} /> PDF
            </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold">
            <tr>
              <th className="px-6 py-4">Cliente</th>
              <th className="px-6 py-4">Monto Prestado</th>
              <th className="px-6 py-4">Deuda Total</th>
              <th className="px-6 py-4">Pagado</th>
              <th className="px-6 py-4">Saldo Pendiente</th>
              <th className="px-6 py-4">Fecha Inicio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
               <tr>
                 <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                   No hay préstamos en esta categoría con los filtros actuales.
                 </td>
               </tr>
            ) : (
              data.map(loan => {
                const totalDue = loan.amount * (1 + loan.interestRate / 100);
                const balance = totalDue - loan.totalPaid;
                const symbol = loan.currency === 'USD' ? '$' : 'C$';
                
                return (
                  <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{getClientName(loan.clientId)}</p>
                      <p className="text-xs text-slate-400">ID: {loan.id}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{symbol}{loan.amount.toLocaleString('es-NI', {minimumFractionDigits: 2})}</td>
                    <td className="px-6 py-4 font-medium text-slate-900">{symbol}{totalDue.toLocaleString('es-NI', {minimumFractionDigits: 2})}</td>
                    <td className="px-6 py-4 text-green-600">{symbol}{loan.totalPaid.toLocaleString('es-NI', {minimumFractionDigits: 2})}</td>
                    <td className={`px-6 py-4 font-bold ${type === 'overdue' ? 'text-red-600' : 'text-indigo-600'}`}>
                      {symbol}{balance.toLocaleString('es-NI', {minimumFractionDigits: 2})}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{loan.startDate}</td>
                  </tr>
                );
              })
            )}
          </tbody>
          {/* Table Footer with Totals */}
          {data.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300">
                <tr>
                    <td className="px-6 py-4 text-right">TOTALES:</td>
                    <td className="px-6 py-4 text-xs">
                        <div>{formatTotalString(totals.NIO.amount, totals.USD.amount)}</div>
                    </td>
                    <td className="px-6 py-4"></td>
                    <td className="px-6 py-4 text-xs text-green-700">
                        <div>{formatTotalString(totals.NIO.paid, totals.USD.paid)}</div>
                    </td>
                    <td className="px-6 py-4 text-xs text-indigo-700">
                        <div>{formatTotalString(totals.NIO.balance, totals.USD.balance)}</div>
                    </td>
                    <td></td>
                </tr>
              </tfoot>
          )}
        </table>
      </div>
    </div>
    );
  };

  const PaymentsView = () => {
    const totals = getTableTotals(allPayments, 'payment');
    
    return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-300">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
        <div>
           <h3 className="font-bold text-slate-800">Historial de Transacciones</h3>
           <p className="text-xs text-slate-500">
             {allPayments.length} registros filtrados
           </p>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={() => handleExportExcel(allPayments, `Reporte_Pagos_${new Date().toISOString().slice(0,10)}`)}
                className="bg-white text-slate-700 border border-slate-300 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-slate-50"
            >
               <FileSpreadsheet size={14}/> Excel
            </button>
            <button 
                onClick={() => handleGeneratePDF('payments', null)}
                className="bg-white text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-indigo-50"
            >
               <Download size={14}/> PDF
            </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-white text-xs uppercase text-slate-500 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-6 py-3">Fecha</th>
              <th className="px-6 py-3">Cliente</th>
              <th className="px-6 py-3">Monto</th>
              <th className="px-6 py-3">Desglose (P/I/M)</th>
              <th className="px-6 py-3">Nota</th>
              <th className="px-6 py-3">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {allPayments.length === 0 ? (
               <tr>
                 <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                   No hay pagos registrados con los filtros actuales.
                 </td>
               </tr>
            ) : (
              allPayments.map((payment) => {
                const symbol = payment.currency === 'USD' ? '$' : 'C$';
                return (
                <tr key={payment.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-3 text-sm text-slate-600 flex items-center gap-2">
                    <Calendar size={14} className="text-slate-400" />
                    {payment.date}
                  </td>
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {payment.clientName}
                  </td>
                  <td className="px-6 py-3 font-bold text-green-600">
                    +{symbol}{payment.amount.toLocaleString('es-NI', {minimumFractionDigits: 2})}
                  </td>
                   <td className="px-6 py-3 text-xs text-slate-500 font-mono">
                    {payment.breakdown ? (
                        <div className="flex gap-2">
                            <span className="text-green-600" title="Capital">C:{symbol}{payment.breakdown.principal.toFixed(0)}</span>
                            <span className="text-indigo-600" title="Interés">I:{symbol}{payment.breakdown.interest.toFixed(0)}</span>
                            {payment.breakdown.penalty > 0 && <span className="text-red-600" title="Mora">M:{symbol}{payment.breakdown.penalty.toFixed(0)}</span>}
                        </div>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-3 text-sm text-slate-500 italic">
                    {payment.note || '-'}
                  </td>
                  <td className="px-6 py-3">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      payment.loanStatus === LoanStatus.ACTIVE ? 'bg-green-50 text-green-600 border-green-100' :
                      payment.loanStatus === LoanStatus.OVERDUE ? 'bg-red-50 text-red-600 border-red-100' :
                      'bg-slate-50 text-slate-600 border-slate-100'
                    }`}>
                      {payment.loanStatus}
                    </span>
                  </td>
                </tr>
              )})
            )}
          </tbody>
           {/* Table Footer with Totals */}
           {allPayments.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-800 border-t-2 border-slate-300">
                <tr>
                    <td className="px-6 py-4 text-right" colSpan={2}>TOTAL RECAUDADO:</td>
                    <td className="px-6 py-4 text-sm font-black text-green-700">
                        <div>{formatTotalString(totals.NIO.amount, totals.USD.amount)}</div>
                    </td>
                    <td colSpan={3}></td>
                </tr>
              </tfoot>
          )}
        </table>
      </div>
    </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-bold text-slate-800">Reportes y Análisis Avanzado</h2>
        
        {/* Advanced Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 items-end xl:items-center">
             <div className="flex items-center gap-2 text-slate-500 font-medium">
                <Filter size={18}/> Filtros:
             </div>
             
             <div className="flex flex-col md:flex-row gap-4 flex-1 w-full">
                <div className="flex-1">
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Rango de Fechas</label>
                    <div className="flex gap-2">
                         <input 
                            type="date" 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                            value={filterStartDate}
                            onChange={(e) => setFilterStartDate(e.target.value)}
                         />
                         <span className="self-center text-slate-400">-</span>
                         <input 
                            type="date" 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                            value={filterEndDate}
                            onChange={(e) => setFilterEndDate(e.target.value)}
                         />
                    </div>
                </div>
                
                <div className="flex-1">
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Cliente</label>
                    <div className="relative">
                        <User size={16} className="absolute left-3 top-2.5 text-slate-400"/>
                        <select 
                            className="w-full pl-9 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                            value={filterClientId}
                            onChange={(e) => setFilterClientId(e.target.value)}
                        >
                            <option value="ALL">Todos los Clientes</option>
                            {clients.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
             </div>
             
             <button 
                onClick={() => { setFilterStartDate(''); setFilterEndDate(''); setFilterClientId('ALL'); }}
                className="px-4 py-2 text-slate-500 hover:text-red-500 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2"
             >
                <X size={16}/> Limpiar
             </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <div className="flex min-w-max">
          <TabButton id="financials" label="Estados Financieros" icon={PieChart} />
          <TabButton id="active" label="Préstamos Activos" icon={Wallet} />
          <TabButton id="overdue" label="Préstamos Vencidos" icon={AlertTriangle} />
          <TabButton id="payments" label="Historial de Pagos" icon={History} />
        </div>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {activeTab === 'financials' && <FinancialsView />}
        {activeTab === 'active' && <LoanTableView data={activeLoans} type="active" />}
        {activeTab === 'overdue' && <LoanTableView data={overdueLoans} type="overdue" />}
        {activeTab === 'payments' && <PaymentsView />}
      </div>
    </div>
  );
};

export default Reports;
