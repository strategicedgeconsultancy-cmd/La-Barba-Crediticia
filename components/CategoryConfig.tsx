
import React, { useState } from 'react';
import { ClientCategory } from '../types';
import { Save, Plus, Trash2, Tag, X, Edit2 } from 'lucide-react';

interface CategoryConfigProps {
  categories: ClientCategory[];
  onSave: (category: ClientCategory) => void;
  onDelete: (id: string) => void;
  onCancel: () => void;
}

const COLOR_PRESETS = [
  { name: 'Ámbar (VIP)', class: 'bg-amber-100 text-amber-800 border-amber-200' },
  { name: 'Azul (Nuevo)', class: 'bg-blue-100 text-blue-800 border-blue-200' },
  { name: 'Rojo (Riesgo)', class: 'bg-red-100 text-red-800 border-red-200' },
  { name: 'Verde (Bueno)', class: 'bg-green-100 text-green-800 border-green-200' },
  { name: 'Gris (Estándar)', class: 'bg-slate-100 text-slate-800 border-slate-200' },
  { name: 'Morado (Especial)', class: 'bg-purple-100 text-purple-800 border-purple-200' },
  { name: 'Rosa (Promoción)', class: 'bg-pink-100 text-pink-800 border-pink-200' },
];

const CategoryConfig: React.FC<CategoryConfigProps> = ({ categories, onSave, onDelete, onCancel }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<ClientCategory>>({
    name: '',
    color: COLOR_PRESETS[0].class,
    description: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    onSave({
      id: editingId || Date.now().toString(),
      name: formData.name,
      color: formData.color || COLOR_PRESETS[4].class,
      description: formData.description
    });
    
    // Reset form
    setEditingId(null);
    setFormData({ name: '', color: COLOR_PRESETS[0].class, description: '' });
  };

  const handleEdit = (cat: ClientCategory) => {
    setEditingId(cat.id);
    setFormData(cat);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 animate-in fade-in">
      <div className="bg-slate-900 p-6 rounded-t-xl text-white flex justify-between items-center">
        <div>
           <h2 className="text-xl font-bold flex items-center gap-2">
             <Tag className="text-indigo-400"/> Gestión de Categorías
           </h2>
           <p className="text-slate-400 text-sm mt-1">Clasifique a sus clientes para mejor organización.</p>
        </div>
        <button onClick={onCancel} className="text-slate-400 hover:text-white">
          <X size={24} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
        {/* Form Column */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 h-fit">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            {editingId ? <Edit2 size={16}/> : <Plus size={16}/>}
            {editingId ? 'Editar Categoría' : 'Nueva Categoría'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nombre</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full rounded-lg border-slate-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                placeholder="Ej. VIP, Moroso..."
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Descripción</label>
              <textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full rounded-lg border-slate-300 border p-2 focus:ring-2 focus:ring-indigo-500"
                placeholder="Breve descripción..."
                rows={2}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">Color / Estilo</label>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFormData({...formData, color: preset.class})}
                    className={`text-xs px-2 py-1.5 rounded border transition-all ${
                      formData.color === preset.class 
                        ? 'ring-2 ring-indigo-500 ring-offset-1 ' + preset.class 
                        : 'opacity-60 bg-white border-slate-200 hover:opacity-100'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className={`mt-3 px-3 py-1.5 rounded border text-center text-sm font-medium ${formData.color}`}>
                 Vista Previa: {formData.name || 'Nombre Categoría'}
              </div>
            </div>

            <div className="pt-2 flex gap-2">
               {editingId && (
                 <button 
                   type="button"
                   onClick={() => { setEditingId(null); setFormData({ name: '', color: COLOR_PRESETS[0].class, description: '' }); }}
                   className="flex-1 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-white"
                 >
                   Cancelar
                 </button>
               )}
               <button 
                 type="submit"
                 className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 flex items-center justify-center gap-2"
               >
                 <Save size={16}/> {editingId ? 'Actualizar' : 'Guardar'}
               </button>
            </div>
          </form>
        </div>

        {/* List Column */}
        <div className="md:col-span-2 space-y-4">
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map(cat => (
                <div key={cat.id} className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-shadow flex flex-col justify-between group">
                   <div>
                      <div className="flex justify-between items-start">
                         <span className={`px-3 py-1 rounded-full text-xs font-bold border ${cat.color}`}>
                           {cat.name}
                         </span>
                         <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleEdit(cat)} className="p-1.5 text-slate-400 hover:text-indigo-600 bg-slate-50 hover:bg-white rounded border border-transparent hover:border-slate-200">
                               <Edit2 size={14}/>
                            </button>
                            <button onClick={() => onDelete(cat.id)} className="p-1.5 text-slate-400 hover:text-red-600 bg-slate-50 hover:bg-white rounded border border-transparent hover:border-slate-200">
                               <Trash2 size={14}/>
                            </button>
                         </div>
                      </div>
                      <p className="text-sm text-slate-500 mt-2">{cat.description || 'Sin descripción'}</p>
                   </div>
                   <div className="mt-4 pt-3 border-t border-slate-50 text-[10px] text-slate-300 font-mono">
                      ID: {cat.id}
                   </div>
                </div>
              ))}

              {categories.length === 0 && (
                <div className="col-span-2 text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                   <Tag size={32} className="mx-auto mb-2 opacity-20"/>
                   <p>No hay categorías registradas.</p>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryConfig;
