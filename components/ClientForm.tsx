
import React, { useState } from 'react';
import { Client, ClientCategory } from '../types';
import { Save, X, Fingerprint, MapPin, Mail, Phone, DollarSign, Activity } from 'lucide-react';

interface ClientFormProps {
  initialData?: Client;
  categories: ClientCategory[];
  onSave: (client: Client) => void;
  onCancel: () => void;
}

const ClientForm: React.FC<ClientFormProps> = ({ initialData, categories, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Client>(
    initialData || {
      id: '',
      name: '',
      email: '',
      phone: '',
      address: '',
      income: 0,
      creditScore: 0,
      categoryId: '',
      documentType: 'Cédula',
      documentId: ''
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      // If no ID (new client), generate one
      id: formData.id || Date.now().toString() 
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 max-w-3xl mx-auto animate-in fade-in zoom-in duration-200">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-xl">
        <h2 className="text-xl font-bold text-slate-800">
          {initialData ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
        </h2>
        <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
          <X size={24} />
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        
        {/* Personal Info Section */}
        <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">Información Personal</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Completo</label>
                    <input
                        type="text"
                        required
                        className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                        placeholder="Nombres y Apellidos"
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                </div>

                {/* Document Type & ID */}
                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Documento</label>
                   <div className="relative">
                        <select
                           className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500 appearance-none bg-white"
                           value={formData.documentType || 'Cédula'}
                           onChange={e => setFormData({...formData, documentType: e.target.value as any})}
                        >
                            <option value="Cédula">Cédula de Identidad</option>
                            <option value="Pasaporte">Pasaporte</option>
                            <option value="Residencia">Cédula de Residencia</option>
                            <option value="Otro">Otro Documento</option>
                        </select>
                        <Fingerprint className="absolute right-3 top-2.5 text-slate-400" size={18}/>
                   </div>
                </div>

                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">No. Documento / ID</label>
                   <input
                        type="text"
                        required
                        className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500 font-mono"
                        placeholder="001-000000-0000A"
                        value={formData.documentId || ''}
                        onChange={e => setFormData({...formData, documentId: e.target.value})}
                    />
                </div>
            </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">Datos de Contacto</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
                <div className="relative">
                    <Mail className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                    <input
                      type="email"
                      required
                      className="w-full pl-10 rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                      value={formData.email}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                    />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono / Celular</label>
                <div className="relative">
                    <Phone className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                    <input
                      type="tel"
                      required
                      className="w-full pl-10 rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                      value={formData.phone}
                      onChange={e => setFormData({...formData, phone: e.target.value})}
                    />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Dirección Domiciliar</label>
              <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                  <input
                    type="text"
                    required
                    className="w-full pl-10 rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                  />
              </div>
            </div>
        </div>

        {/* Financial Info */}
        <div className="space-y-4">
             <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">Perfil Financiero</h3>
             
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                   <select 
                       className="w-full rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                       value={formData.categoryId || ''}
                       onChange={e => setFormData({...formData, categoryId: e.target.value})}
                   >
                       <option value="">-- Sin Categoría --</option>
                       {categories.map(cat => (
                           <option key={cat.id} value={cat.id}>{cat.name}</option>
                       ))}
                   </select>
                </div>

                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Ingreso Mensual ($)</label>
                   <div className="relative">
                       <DollarSign className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                       <input
                         type="number"
                         required
                         min="0"
                         className="w-full pl-10 rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                         value={formData.income}
                         onChange={e => setFormData({...formData, income: Number(e.target.value)})}
                       />
                   </div>
                </div>

                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-1">Score Crediticio</label>
                   <div className="relative">
                       <Activity className="absolute left-3 top-2.5 text-slate-400" size={18}/>
                       <input
                         type="number"
                         min="0"
                         max="850"
                         className="w-full pl-10 rounded-lg border-slate-300 border p-2.5 focus:ring-2 focus:ring-indigo-500"
                         value={formData.creditScore || ''}
                         onChange={e => setFormData({...formData, creditScore: Number(e.target.value)})}
                         placeholder="0 - 850"
                       />
                   </div>
                </div>
             </div>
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
            Guardar Cliente
          </button>
        </div>
      </form>
    </div>
  );
};

export default ClientForm;
