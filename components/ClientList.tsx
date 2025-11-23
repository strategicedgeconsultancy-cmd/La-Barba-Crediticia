import React, { useState, useRef } from 'react';
import { Client, ClientCategory, Loan, LoanStatus } from '../types';
import { Mail, Phone, MapPin, CreditCard, Edit, History, Trash2, Eye, EyeOff, Search, Fingerprint, X, Upload } from 'lucide-react';
import { maskSensitiveData } from '../services/securityService';

interface ClientListProps {
  clients: Client[];
  loans: Loan[]; // Needed to calculate status
  categories: ClientCategory[];
  onEdit: (client: Client) => void;
  onViewHistory: (client: Client) => void;
  onDelete: (client: Client) => void;
  onAdd: () => void;
  onImport: (file: File) => void;
}

const ClientList: React.FC<ClientListProps> = ({ clients, loans, categories, onEdit, onViewHistory, onDelete, onAdd, onImport }) => {
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getCategory = (id?: string) => {
    return categories.find(c => c.id === id);
  };

  // Helper to check if client has active loans
  const hasActiveLoans = (clientId: string) => {
      return loans.some(l => l.clientId === clientId && (l.status === LoanStatus.ACTIVE || l.status === LoanStatus.OVERDUE));
  };

  // Filtering Logic
  const filteredClients = clients.filter(client => {
      // 1. Status Filter
      if (filterStatus === 'ACTIVE' && !hasActiveLoans(client.id)) return false;
      if (filterStatus === 'INACTIVE' && hasActiveLoans(client.id)) return false;

      // 2. Search Filter
      const term = searchTerm.toLowerCase();
      const matchesSearch = 
        client.name.toLowerCase().includes(term) ||
        client.email.toLowerCase().includes(term) ||
        (client.documentId && client.documentId.toLowerCase().includes(term)) ||
        client.id.toLowerCase().includes(term);

      return matchesSearch;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if(window.confirm("Se importarán los clientes. Asegúrese que el archivo tenga las columnas: Nombre, Email, Telefono, Direccion, Ingresos, Documento_ID")) {
             onImport(file);
          }
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      
      {/* Header Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-800">Directorio de Clientes</h2>
            <div className="flex gap-2">
                 <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar nombre, cédula..." 
                        className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 w-full"
                    />
                    {searchTerm && (
                        <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            <X size={14}/>
                        </button>
                    )}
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
                    <Upload size={16}/> Importar Excel
                  </button>

                 <button 
                    onClick={onAdd}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    + Nuevo
                  </button>
            </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
            <button 
                onClick={() => setFilterStatus('ALL')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                    filterStatus === 'ALL' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
            >
                Todos ({clients.length})
            </button>
            <button 
                onClick={() => setFilterStatus('ACTIVE')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                    filterStatus === 'ACTIVE' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-green-50'
                }`}
            >
                Con Crédito Activo
            </button>
            <button 
                onClick={() => setFilterStatus('INACTIVE')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                    filterStatus === 'INACTIVE' ? 'bg-slate-500 text-white border-slate-500' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
            >
                Sin Crédito / Inactivos
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClients.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 rounded-xl">
                <Search size={48} className="mx-auto text-slate-300 mb-3"/>
                <p className="text-slate-500">No se encontraron clientes con los filtros seleccionados.</p>
            </div>
        ) : (
            filteredClients.map((client) => {
                const isRevealed = revealedId === client.id;
                const category = getCategory(client.categoryId);
                const isActive = hasActiveLoans(client.id);
                
                return (
                  <div key={client.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow relative">
                    
                    {/* Category Badge */}
                    {category && (
                        <div className={`absolute top-0 right-0 px-3 py-1 rounded-bl-lg text-[10px] font-bold uppercase border-l border-b ${category.color}`}>
                            {category.name}
                        </div>
                    )}
    
                    <div className="p-6 pt-8">
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg border border-indigo-100 relative">
                          {client.name.charAt(0)}
                          <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isActive ? 'bg-green-500' : 'bg-slate-300'}`} title={isActive ? 'Cliente Activo' : 'Cliente Inactivo'}></div>
                        </div>
                        <div className="flex gap-2 mt-1">
                           <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            (client.creditScore || 0) >= 700 ? 'bg-green-50 text-green-700 border-green-100' : 
                            (client.creditScore || 0) >= 600 ? 'bg-yellow-50 text-yellow-700 border-yellow-100' : 'bg-red-50 text-red-700 border-red-100'
                          }`}>
                            Score: {client.creditScore || 'N/A'}
                          </span>
                        </div>
                      </div>
                      
                      <h3 className="text-lg font-bold text-slate-900 leading-tight">{client.name}</h3>
                      
                      {/* Document ID Display */}
                      <div className="flex items-center gap-2 mt-1 mb-4 text-xs font-mono bg-slate-100 w-fit px-2 py-1 rounded text-slate-600">
                         <Fingerprint size={12}/>
                         {client.documentType === 'Cédula' ? 'Céd:' : client.documentType === 'Pasaporte' ? 'Pas:' : 'ID:'} 
                         <span className="font-bold">{client.documentId || 'No Registrado'}</span>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 text-sm text-slate-600">
                          <Mail size={16} className="text-slate-400 shrink-0" />
                          <span className="truncate">{client.email}</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-600">
                          <Phone size={16} className="text-slate-400 shrink-0" />
                          {client.phone}
                        </div>
                        <div className="flex items-start gap-3 text-sm text-slate-600">
                          <MapPin size={16} className="text-slate-400 mt-0.5 shrink-0" />
                          <span className="line-clamp-2 text-xs">{client.address}</span>
                        </div>
                        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <CreditCard size={16} className="text-slate-400" />
                            Ingresos
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-indigo-600 font-bold">
                                {isRevealed ? `$${client.income.toLocaleString()}` : `$${maskSensitiveData(client.income)}`}
                            </span>
                            <button 
                                onClick={() => setRevealedId(isRevealed ? null : client.id)}
                                className="text-slate-400 hover:text-indigo-600"
                            >
                                {isRevealed ? <EyeOff size={14}/> : <Eye size={14}/>}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex justify-between">
                      <button 
                        onClick={() => onEdit(client)}
                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                        title="Editar Información"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => onViewHistory(client)}
                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                        title="Ver Historial"
                      >
                        <History size={18} />
                      </button>
                      <button 
                        onClick={() => onDelete(client)}
                        className="p-2 text-slate-500 hover:text-red-600 hover:bg-white rounded-lg transition-all"
                        title="Eliminar Cliente"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
            })
        )}
      </div>
    </div>
  );
};

export default ClientList;