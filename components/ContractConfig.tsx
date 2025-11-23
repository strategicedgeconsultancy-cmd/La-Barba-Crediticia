
import React, { useState } from 'react';
import { ContractTemplate } from '../types';
import { Save, Info, RefreshCcw, FileText } from 'lucide-react';
import { DEFAULT_CONTRACT_TEMPLATE } from '../constants';

interface ContractConfigProps {
  template: ContractTemplate;
  onSave: (template: ContractTemplate) => void;
  onCancel: () => void;
}

const ContractConfig: React.FC<ContractConfigProps> = ({ template, onSave, onCancel }) => {
  const [formData, setFormData] = useState<ContractTemplate>(template);

  const VARIABLES = [
    '{CLIENT_NAME}', '{CLIENT_ID}', '{CLIENT_ADDRESS}', 
    '{COMPANY_NAME}', '{AMOUNT}', '{CURRENCY}', 
    '{INTEREST_RATE}', '{TERM}', '{START_DATE}', 
    '{TOTAL_PAYMENT}', '{MORATORIUM_RATE}'
  ];

  const handleReset = () => {
    if(window.confirm("¿Restaurar la plantilla predeterminada?")) {
        setFormData(DEFAULT_CONTRACT_TEMPLATE);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 animate-in fade-in">
      <div className="p-6 border-b border-slate-200 bg-slate-900 text-white flex justify-between items-center rounded-t-xl">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FileText className="text-amber-500"/> Configuración de Contratos
          </h2>
          <p className="text-slate-400 text-sm mt-1">Personalice la estructura legal del Pagaré</p>
        </div>
        <button type="button" onClick={handleReset} className="text-xs flex items-center gap-1 text-slate-400 hover:text-white border border-slate-600 px-3 py-1.5 rounded bg-slate-800">
             <RefreshCcw size={12} /> Restaurar Default
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Nombre de la Empresa (Encabezado)</label>
                <input
                    type="text"
                    required
                    className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                    value={formData.companyName}
                    onChange={e => setFormData({...formData, companyName: e.target.value})}
                />
            </div>
            <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Dirección / Teléfono (Subtítulo)</label>
                <input
                    type="text"
                    required
                    className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                    value={formData.companyAddress}
                    onChange={e => setFormData({...formData, companyAddress: e.target.value})}
                />
            </div>
        </div>

        <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Título del Documento</label>
            <input
                type="text"
                required
                className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                value={formData.documentTitle}
                onChange={e => setFormData({...formData, documentTitle: e.target.value})}
            />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-1">Cuerpo del Contrato</label>
                <textarea
                    required
                    rows={15}
                    className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed"
                    value={formData.bodyContent}
                    onChange={e => setFormData({...formData, bodyContent: e.target.value})}
                />
            </div>
            
            {/* Variable Cheat Sheet */}
            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 h-fit">
                <h4 className="text-indigo-800 font-bold text-sm mb-3 flex items-center gap-2">
                    <Info size={16}/> Variables Disponibles
                </h4>
                <p className="text-xs text-indigo-700 mb-3">Copie y pegue estos códigos en el cuerpo del texto. Serán reemplazados automáticamente.</p>
                <div className="flex flex-wrap gap-2">
                    {VARIABLES.map(v => (
                        <code 
                            key={v} 
                            className="bg-white px-2 py-1 rounded border border-indigo-200 text-xs font-mono text-indigo-600 cursor-pointer hover:bg-indigo-100"
                            onClick={() => {
                                navigator.clipboard.writeText(v);
                                alert(`Copiado: ${v}`);
                            }}
                            title="Click para copiar"
                        >
                            {v}
                        </code>
                    ))}
                </div>
            </div>
        </div>

        <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Pie de Página (Texto Legal)</label>
            <input
                type="text"
                className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                value={formData.footerContent}
                onChange={e => setFormData({...formData, footerContent: e.target.value})}
            />
        </div>

        <div className="pt-4 flex gap-3 justify-end border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 flex items-center gap-2"
          >
            <Save size={18} />
            Guardar Plantilla
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContractConfig;
