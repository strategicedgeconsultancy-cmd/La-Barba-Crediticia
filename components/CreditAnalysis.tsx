
import React, { useState, useMemo } from 'react';
import { Client, CreditAnalysisResult, User, CreditAnalysisLog } from '../types';
import { analyzeClientCreditworthiness } from '../services/geminiService';
import { ShieldCheck, TrendingUp, AlertTriangle, Loader2, CheckCircle, Search, DollarSign, Briefcase, History, Clock, X, ThumbsUp, ThumbsDown, List } from 'lucide-react';

interface CreditAnalysisProps {
  clients: Client[];
  currentUser?: User;
  onRecordAnalysis: (clientId: string, result: CreditAnalysisResult, inputs: { expenses: number }, decision: 'APPROVED' | 'REJECTED' | 'PENDING') => void;
  onCancel: () => void;
}

const CreditAnalysis: React.FC<CreditAnalysisProps> = ({ clients, currentUser, onRecordAnalysis, onCancel }) => {
  const [activeTab, setActiveTab] = useState<'new' | 'log'>('new');
  
  // New Analysis State
  const [selectedClientId, setSelectedClientId] = useState('');
  const [expenses, setExpenses] = useState(0);
  const [employment, setEmployment] = useState('Empleado');
  const [dependents, setDependents] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<CreditAnalysisResult | null>(null);
  const [decisionMade, setDecisionMade] = useState(false);

  // History Filter State
  const [historySearchTerm, setHistorySearchTerm] = useState('');

  const selectedClient = clients.find(c => c.id === selectedClientId);

  // --- Aggregate Global Logs ---
  const globalLogs = useMemo(() => {
      const allLogs: (CreditAnalysisLog & { clientName: string, clientId: string })[] = [];
      clients.forEach(c => {
          if (c.creditAnalysisHistory) {
              c.creditAnalysisHistory.forEach(log => {
                  allLogs.push({
                      ...log,
                      clientId: c.id,
                      clientName: c.name
                  });
              });
          }
      });
      return allLogs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [clients]);

  // Filter Global Logs
  const filteredGlobalLogs = globalLogs.filter(log => {
      const term = historySearchTerm.toLowerCase();
      const dateStr = new Date(log.date).toLocaleDateString('es-NI');
      return (
          log.clientName.toLowerCase().includes(term) ||
          dateStr.includes(term) ||
          log.performedBy.toLowerCase().includes(term) ||
          (log.decision && log.decision.toLowerCase().includes(term))
      );
  });

  const handleAnalyze = async () => {
    if (!selectedClient) return;
    setAnalyzing(true);
    setResult(null);
    setDecisionMade(false);

    try {
      const data = await analyzeClientCreditworthiness(selectedClient, expenses, employment, dependents);
      setResult(data);
    } catch (e) {
      alert("Error al conectar con el servicio de análisis");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDecision = (decision: 'APPROVED' | 'REJECTED') => {
      if (!selectedClient || !result) return;
      onRecordAnalysis(selectedClient.id, result, { expenses }, decision);
      setDecisionMade(true);
      alert(decision === 'APPROVED' ? "Crédito Pre-Aprobado y registrado." : "Solicitud Rechazada y registrada.");
  };

  const getRiskColor = (level: string) => {
    switch(level) {
      case 'Bajo': return 'text-green-600 bg-green-50 border-green-200';
      case 'Medio': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'Alto': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Crítico': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 rounded-xl shadow-lg p-6 flex justify-between items-center text-white">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="text-green-400"/> Central de Riesgos (AI)
            </h2>
            <p className="text-slate-400 text-sm mt-1">Evaluación crediticia y registro de decisiones.</p>
          </div>
          <div className="flex gap-2">
             <button 
                onClick={() => setActiveTab('new')}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${activeTab === 'new' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
             >
                <TrendingUp size={16}/> Nueva Evaluación
             </button>
             <button 
                onClick={() => setActiveTab('log')}
                className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${activeTab === 'log' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
             >
                <List size={16}/> Bitácora Global
             </button>
          </div>
      </div>

      {activeTab === 'new' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
                <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Seleccionar Cliente</label>
                <div className="relative">
                    <Search className="absolute left-3 top-3 text-slate-400" size={18} />
                    <select 
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                    value={selectedClientId}
                    onChange={(e) => {
                        setSelectedClientId(e.target.value);
                        setResult(null); 
                        setDecisionMade(false);
                    }}
                    >
                    <option value="">-- Buscar Cliente --</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                </div>

                {selectedClientId && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Gastos Mensuales</label>
                        <div className="relative">
                            <span className="absolute left-3 top-2.5 text-slate-400 text-sm">$</span>
                            <input 
                            type="number" 
                            value={expenses}
                            onChange={e => setExpenses(Number(e.target.value))}
                            className="w-full pl-7 pr-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        </div>
                        <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Dependientes</label>
                        <input 
                            type="number" 
                            value={dependents}
                            onChange={e => setDependents(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Situación Laboral</label>
                        <div className="grid grid-cols-2 gap-2">
                        {['Empleado', 'Independiente', 'Comerciante', 'Informal'].map(type => (
                            <button
                            key={type}
                            onClick={() => setEmployment(type)}
                            className={`py-2 px-3 text-xs font-medium rounded border ${
                                employment === type 
                                ? 'bg-indigo-600 text-white border-indigo-600' 
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                            >
                            {type}
                            </button>
                        ))}
                        </div>
                    </div>

                    <button
                        onClick={handleAnalyze}
                        disabled={analyzing}
                        className="w-full mt-4 bg-indigo-600 text-white py-3 rounded-lg font-bold shadow-md hover:bg-indigo-700 transition-all flex justify-center items-center gap-2"
                    >
                        {analyzing ? <Loader2 className="animate-spin"/> : <TrendingUp size={20}/>}
                        {analyzing ? 'Analizando Perfil...' : 'Ejecutar Análisis de Crédito'}
                    </button>
                </div>
                )}
            </div>

            {/* Results Area */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 flex flex-col justify-center items-center min-h-[300px]">
                {!result ? (
                <div className="text-center text-slate-400">
                    <ShieldCheck size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Seleccione un cliente y complete los datos para ver la evaluación de IA.</p>
                </div>
                ) : (
                <div className="w-full space-y-6 animate-in zoom-in duration-300">
                    
                    {/* Score Header */}
                    <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                    <div>
                        <p className="text-sm text-slate-500">Score Calculado</p>
                        <p className="text-4xl font-black text-slate-800">{result.score}<span className="text-lg text-slate-400 font-normal">/100</span></p>
                    </div>
                    <div className={`px-4 py-2 rounded-lg border font-bold text-center ${getRiskColor(result.riskLevel)}`}>
                        <p className="text-xs uppercase opacity-75">Nivel de Riesgo</p>
                        <p className="text-lg">{result.riskLevel}</p>
                    </div>
                    </div>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 text-indigo-600 mb-1">
                        <DollarSign size={16}/>
                        <span className="text-xs font-bold uppercase">Cupo Máximo</span>
                        </div>
                        <p className="text-xl font-bold text-slate-800">${result.maxApprovedAmount.toLocaleString()}</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 text-red-500 mb-1">
                        <AlertTriangle size={16}/>
                        <span className="text-xs font-bold uppercase">Prob. Impago</span>
                        </div>
                        <p className="text-xl font-bold text-slate-800">{result.probabilityOfDefault}%</p>
                    </div>
                    </div>

                    {/* Recommendations */}
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <h4 className="text-blue-800 font-bold text-sm mb-2 flex items-center gap-2">
                        <Briefcase size={16}/> Recomendaciones del Sistema
                    </h4>
                    <ul className="space-y-2">
                        {result.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-xs text-blue-700 flex items-start gap-2">
                            <CheckCircle size={14} className="mt-0.5 shrink-0" />
                            {rec}
                        </li>
                        ))}
                    </ul>
                    </div>

                    {/* DECISION BUTTONS */}
                    {!decisionMade && (
                        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200">
                            <button 
                                onClick={() => handleDecision('REJECTED')}
                                className="flex items-center justify-center gap-2 py-3 bg-white border border-red-200 text-red-600 hover:bg-red-50 font-bold rounded-lg transition-colors"
                            >
                                <ThumbsDown size={18} /> Rechazar
                            </button>
                            <button 
                                onClick={() => handleDecision('APPROVED')}
                                className="flex items-center justify-center gap-2 py-3 bg-green-600 text-white hover:bg-green-700 font-bold rounded-lg shadow-md transition-colors"
                            >
                                <ThumbsUp size={18} /> Pre-Aprobar
                            </button>
                        </div>
                    )}
                    {decisionMade && (
                        <div className="p-3 bg-slate-100 rounded-lg text-center text-slate-600 font-medium text-sm">
                            <CheckCircle size={16} className="inline mr-2"/> Decisión registrada en bitácora.
                        </div>
                    )}
                </div>
                )}
            </div>
            </div>
        </div>
      )}

      {activeTab === 'log' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="flex items-center gap-2">
                     <List className="text-slate-500" size={18}/>
                     <div>
                        <h3 className="font-bold text-slate-800">Bitácora Global de Evaluaciones</h3>
                        <p className="text-xs text-slate-500">Historial completo de aprobaciones y rechazos</p>
                     </div>
                  </div>
                  
                  {/* Search Filter */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Buscar cliente, fecha..."
                        className="w-full pl-9 pr-8 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        value={historySearchTerm}
                        onChange={(e) => setHistorySearchTerm(e.target.value)}
                    />
                    {historySearchTerm && (
                        <button 
                          onClick={() => setHistorySearchTerm('')} 
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                  </div>
              </div>

              <div className="overflow-x-auto">
                  <table className="w-full text-left">
                      <thead className="bg-white text-xs uppercase text-slate-500 font-semibold border-b border-slate-100">
                          <tr>
                              <th className="px-6 py-3">Fecha</th>
                              <th className="px-6 py-3">Cliente</th>
                              <th className="px-6 py-3">Analista</th>
                              <th className="px-6 py-3">Score</th>
                              <th className="px-6 py-3">Riesgo</th>
                              <th className="px-6 py-3">Decisión</th>
                              <th className="px-6 py-3">Cupo</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {filteredGlobalLogs.length === 0 ? (
                             <tr>
                                <td colSpan={7} className="px-6 py-8 text-center text-slate-400 text-sm">
                                   No hay registros de evaluaciones disponibles.
                                </td>
                             </tr>
                          ) : (
                            filteredGlobalLogs.map(log => (
                                <tr key={log.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-3 text-sm text-slate-600 flex items-center gap-2">
                                        <Clock size={14} className="text-slate-400"/>
                                        {new Date(log.date).toLocaleDateString('es-NI')}
                                    </td>
                                    <td className="px-6 py-3 font-medium text-slate-900">
                                        {log.clientName}
                                    </td>
                                    <td className="px-6 py-3 text-sm text-slate-500">
                                        {log.performedBy}
                                    </td>
                                    <td className="px-6 py-3 font-bold text-slate-700">
                                        {log.score}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                            log.riskLevel === 'Bajo' ? 'bg-green-100 text-green-700 border-green-200' :
                                            log.riskLevel === 'Medio' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                            'bg-red-100 text-red-700 border-red-200'
                                        }`}>
                                            {log.riskLevel}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3">
                                        {log.decision === 'APPROVED' ? (
                                            <span className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded w-fit">
                                                <CheckCircle size={12}/> APROBADO
                                            </span>
                                        ) : log.decision === 'REJECTED' ? (
                                            <span className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded w-fit">
                                                <X size={12}/> RECHAZADO
                                            </span>
                                        ) : (
                                            <span className="text-xs text-slate-400 italic">Pendiente</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-3 text-sm text-slate-600 font-mono">
                                        ${log.maxApprovedAmount.toLocaleString()}
                                    </td>
                                </tr>
                            ))
                          )}
                      </tbody>
                  </table>
              </div>
          </div>
      )}
    </div>
  );
};

export default CreditAnalysis;
