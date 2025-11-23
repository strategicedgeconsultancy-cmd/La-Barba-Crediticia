
import React, { useState } from 'react';
import { Loan, LoanStatus, Client, ViewState, Currency } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { TrendingUp, AlertCircle, DollarSign, Users, Bell, Calendar, Activity, Wallet, Info } from 'lucide-react';

interface DashboardProps {
  loans: Loan[];
  clientCount: number;
  clients: Client[];
  onNavigate: (view: ViewState, filter?: any) => void;
}

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#6366F1'];
const RISK_COLORS = ['#10B981', '#fbbf24', '#ef4444']; // Low, Mid, High

const Dashboard: React.FC<DashboardProps> = ({ loans, clientCount, clients, onNavigate }) => {
  const [chartCurrency, setChartCurrency] = useState<Currency>('NIO');

  // --- SEPARATE CURRENCY LOGIC ---
  
  // 1. Calculate Totals separately
  const totalLentNIO = loans.filter(l => l.currency === 'NIO').reduce((acc, l) => acc + l.amount, 0);
  const totalLentUSD = loans.filter(l => l.currency === 'USD').reduce((acc, l) => acc + l.amount, 0);

  const totalPaidNIO = loans.filter(l => l.currency === 'NIO').reduce((acc, l) => acc + l.totalPaid, 0);
  const totalPaidUSD = loans.filter(l => l.currency === 'USD').reduce((acc, l) => acc + l.totalPaid, 0);
  
  const activeLoans = loans.filter(l => l.status === LoanStatus.ACTIVE).length;
  const overdueLoans = loans.filter(l => l.status === LoanStatus.OVERDUE).length;

  // 2. Formatting Helpers
  const formatNIO = (amount: number) => new Intl.NumberFormat('es-NI', { style: 'currency', currency: 'NIO', minimumFractionDigits: 0 }).format(amount);
  const formatUSD = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(amount);

  // 3. Status Distribution (Pie)
  const statusData = [
    { name: 'Activos', value: loans.filter(l => l.status === LoanStatus.ACTIVE).length },
    { name: 'Pagados', value: loans.filter(l => l.status === LoanStatus.PAID).length },
    { name: 'Vencidos', value: loans.filter(l => l.status === LoanStatus.OVERDUE).length },
  ].filter(d => d.value > 0);

  // 4. Cash Flow Mock Data - Needs to adjust based on selected currency
  const cashFlowDataNIO = [
    { name: 'Ene', colocacion: 40000, cobro: 25000 },
    { name: 'Feb', colocacion: 35000, cobro: 28000 },
    { name: 'Mar', colocacion: 50000, cobro: 32000 },
  ];
  
  const cashFlowDataUSD = [
    { name: 'Ene', colocacion: 1200, cobro: 800 },
    { name: 'Feb', colocacion: 1500, cobro: 900 },
    { name: 'Mar', colocacion: 2000, cobro: 1100 },
  ];

  const currentChartData = chartCurrency === 'NIO' ? cashFlowDataNIO : cashFlowDataUSD;

  // 5. Risk Distribution
  const riskData = [
    { name: 'Riesgo Bajo', value: loans.filter(l => (l.aiRiskAnalysis?.score || 0) > 70).length + 2 },
    { name: 'Riesgo Medio', value: loans.filter(l => (l.aiRiskAnalysis?.score || 0) >= 40 && (l.aiRiskAnalysis?.score || 0) <= 70).length + 1 },
    { name: 'Riesgo Alto', value: loans.filter(l => (l.aiRiskAnalysis?.score || 0) < 40).length + 1 },
  ];

  // Automatic Reminders Logic
  const reminders = loans
    .filter(l => l.status === LoanStatus.ACTIVE || l.status === LoanStatus.OVERDUE)
    .map(l => {
        const nextPayment = l.schedule.find(s => s.balance > 0) || { dueDate: new Date().toISOString().split('T')[0] };
        return {
            id: l.id,
            client: clients.find(c => c.id === l.clientId)?.name || 'Cliente',
            date: nextPayment.dueDate || l.startDate,
            status: l.status,
            amount: l.amount / l.termMonths,
            currency: l.currency
        };
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        
        {/* Card 1: Cartera */}
        <div 
          onClick={() => onNavigate('loans', 'ALL')}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 relative overflow-visible group cursor-pointer hover:shadow-md transition-all"
        >
          <div className="absolute right-0 top-0 h-full w-1 bg-amber-500 rounded-r-xl"></div>
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-slate-500">Cartera Total</p>
              <div className="group/info relative">
                <Info size={14} className="text-slate-400 hover:text-amber-500 transition-colors" />
                <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-xl opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-50">
                   Representa el valor total de los préstamos otorgados que aún están en curso, desglosado por moneda.
                </div>
              </div>
            </div>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg group-hover:scale-110 transition-transform">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="space-y-1">
             <div className="flex justify-between items-baseline">
                <span className="text-xs font-bold text-slate-400 w-8">NIO</span>
                <h3 className="text-xl font-bold text-slate-800">{formatNIO(totalLentNIO)}</h3>
             </div>
             <div className="flex justify-between items-baseline border-t border-slate-100 pt-1">
                <span className="text-xs font-bold text-slate-400 w-8">USD</span>
                <h3 className="text-xl font-bold text-green-700">{formatUSD(totalLentUSD)}</h3>
             </div>
          </div>
          <span className="text-[10px] text-slate-400 flex items-center mt-3 font-medium">
             Multi-divisa separado
          </span>
        </div>

        {/* Card 2: Recaudación */}
        <div 
          onClick={() => onNavigate('reports')}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-visible group cursor-pointer hover:shadow-md transition-all"
        >
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-slate-500">Recaudado</p>
              <div className="group/info relative">
                <Info size={14} className="text-slate-400 hover:text-green-500 transition-colors" />
                <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-xl opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-50">
                   Monto total de dinero recuperado a través de los pagos registrados (Capital + Interés + Mora).
                </div>
              </div>
            </div>
            <div className="p-2 bg-green-50 text-green-600 rounded-lg group-hover:scale-110 transition-transform">
              <Wallet size={20} />
            </div>
          </div>
          <div className="space-y-1">
             <div className="flex justify-between items-baseline">
                <span className="text-xs font-bold text-slate-400 w-8">NIO</span>
                <h3 className="text-xl font-bold text-slate-800">{formatNIO(totalPaidNIO)}</h3>
             </div>
             <div className="flex justify-between items-baseline border-t border-slate-100 pt-1">
                <span className="text-xs font-bold text-slate-400 w-8">USD</span>
                <h3 className="text-xl font-bold text-green-700">{formatUSD(totalPaidUSD)}</h3>
             </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-green-500 h-full rounded-full w-1/2"></div>
          </div>
        </div>

        {/* Card 3: Clientes */}
        <div 
          onClick={() => onNavigate('clients')}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-visible cursor-pointer hover:shadow-md transition-all"
        >
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                 <p className="text-sm font-medium text-slate-500">Clientes Activos</p>
                 <div className="group/info relative">
                    <Info size={14} className="text-slate-400 hover:text-blue-500 transition-colors" />
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-xl opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-50">
                       Número total de clientes únicos que tienen al menos un préstamo con saldo pendiente actualmente.
                    </div>
                 </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{clientCount}</h3>
            </div>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Users size={24} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-3">{activeLoans} créditos en curso</p>
        </div>

        {/* Card 4: Mora */}
        <div 
          onClick={() => onNavigate('loans', LoanStatus.OVERDUE)}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-visible cursor-pointer hover:shadow-md transition-all"
        >
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                 <p className="text-sm font-medium text-slate-500">Créditos en Mora</p>
                 <div className="group/info relative">
                    <Info size={14} className="text-slate-400 hover:text-red-500 transition-colors" />
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded shadow-xl opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-50">
                       Cantidad de préstamos que han superado su fecha de pago acordada y están generando intereses moratorios.
                    </div>
                 </div>
              </div>
              <h3 className="text-2xl font-bold text-red-600 mt-1">{overdueLoans}</h3>
            </div>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg animate-pulse">
              <AlertCircle size={24} />
            </div>
          </div>
          <p className="text-xs text-red-500 mt-3 font-medium">Ver Detalles</p>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cash Flow Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200 min-h-[400px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-2">
            <h4 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Activity className="text-amber-500" size={20}/>
              Flujo de Caja ({chartCurrency})
            </h4>
            <div className="flex items-center gap-4">
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button 
                        onClick={() => setChartCurrency('NIO')}
                        className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${chartCurrency === 'NIO' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500'}`}
                    >
                        Ver C$
                    </button>
                    <button 
                        onClick={() => setChartCurrency('USD')}
                        className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${chartCurrency === 'USD' ? 'bg-white shadow-sm text-green-600' : 'text-slate-500'}`}
                    >
                        Ver $
                    </button>
                </div>
                <div className="flex gap-2 text-xs">
                    <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-amber-500"></div> Colocación</span>
                    <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-green-400"></div> Cobranza</span>
                </div>
            </div>
          </div>
          
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={currentChartData}>
              <defs>
                <linearGradient id="colorCol" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCob" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
              <Tooltip 
                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} 
                labelStyle={{color: '#1e293b', fontWeight: 'bold'}}
              />
              <Area type="monotone" dataKey="colocacion" stroke="#d97706" strokeWidth={3} fillOpacity={1} fill="url(#colorCol)" name="Préstamos Nuevos" />
              <Area type="monotone" dataKey="cobro" stroke="#34D399" strokeWidth={3} fillOpacity={1} fill="url(#colorCob)" name="Cobros Realizados" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Notifications & Reminders */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full min-h-[400px]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Bell size={18} className="text-orange-500" />
                    Agenda de Cobro
                </h4>
                <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">{reminders.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
                {reminders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                      <Calendar size={48} className="mb-2 opacity-20"/>
                      <p className="text-sm">No hay cobros pendientes</p>
                    </div>
                ) : (
                    <div className="space-y-1">
                        {reminders.map((r, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-lg transition-colors border-b border-slate-50 last:border-0 cursor-pointer">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold ${r.status === LoanStatus.OVERDUE ? 'bg-red-500' : 'bg-amber-500'}`}>
                                  {new Date(r.date).getDate()}
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-800 line-clamp-1">{r.client}</p>
                                    <p className="text-xs text-slate-500">Vence: {new Date(r.date).toLocaleDateString()}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-slate-700">
                                      {r.currency === 'USD' ? '$' : 'C$'}{r.amount.toFixed(0)}
                                    </p>
                                    <span className={`text-[10px] ${r.status === LoanStatus.OVERDUE ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                                        {r.status === LoanStatus.OVERDUE ? 'VENCIDO' : 'Normal'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <div className="p-3 border-t border-slate-100">
                <button 
                  onClick={() => onNavigate('loans', 'ALL')}
                  className="w-full py-2 text-xs text-amber-600 bg-amber-50 rounded-lg font-medium hover:bg-amber-100 transition-colors"
                >
                    Ver Calendario Completo
                </button>
            </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Portfolio Status Donut */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
          <h4 className="text-sm font-bold text-slate-600 uppercase mb-4 tracking-wider">Estado de Cartera</h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{borderRadius: '8px', border: 'none'}} />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Risk Distribution Donut */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-80">
          <h4 className="text-sm font-bold text-slate-600 uppercase mb-4 tracking-wider">Distribución de Riesgo (AI)</h4>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={riskData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {riskData.map((entry, index) => (
                  <Cell key={`cell-risk-${index}`} fill={RISK_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{borderRadius: '8px', border: 'none'}} />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        {/* Mobile App Promo */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-xl shadow-lg text-white flex flex-col justify-between h-80 relative overflow-hidden">
           <div className="relative z-10">
             <div className="bg-white/10 w-fit p-2 rounded-lg mb-4">
               <Activity className="text-green-400" />
             </div>
             <h4 className="text-xl font-bold mb-2">La Barba App</h4>
             <p className="text-slate-300 text-sm">Gestiona cobros en campo. Escanea códigos QR de clientes y registra pagos sin conexión.</p>
           </div>
           
           <div className="relative z-10 grid grid-cols-2 gap-3 mt-4">
              <button className="bg-white text-slate-900 py-2 rounded-lg text-sm font-bold hover:bg-slate-100 transition-colors">
                Descargar iOS
              </button>
              <button className="bg-amber-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-amber-500 transition-colors">
                Android
              </button>
           </div>
           <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-amber-500/20 rounded-full blur-2xl"></div>
           <div className="absolute top-10 right-10 w-20 h-20 bg-blue-500/20 rounded-full blur-xl"></div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
