
import React, { useState, useRef } from 'react';
import { User } from '../types';
import { Save, Camera, Lock, Mail, User as UserIcon, X, Loader2 } from 'lucide-react';

interface ProfileSettingsProps {
  user: User;
  onSave: (updatedUser: User) => void;
  onCancel: () => void;
}

const ProfileSettings: React.FC<ProfileSettingsProps> = ({ user, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    password: user.password || '',
    avatar: user.avatar || ''
  });
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
          alert("La imagen es muy pesada. Máximo 2MB.");
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, avatar: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // Simulate network delay
    setTimeout(() => {
        onSave({
            ...user,
            ...formData
        });
        setSaving(false);
    }, 800);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 animate-in fade-in max-w-2xl mx-auto">
      <div className="bg-slate-900 p-6 rounded-t-xl text-white flex justify-between items-center">
        <div>
           <h2 className="text-xl font-bold flex items-center gap-2">
             <UserIcon className="text-indigo-400"/> Mi Perfil
           </h2>
           <p className="text-slate-400 text-sm mt-1">Actualice su información personal y credenciales.</p>
        </div>
        <button onClick={onCancel} className="text-slate-400 hover:text-white">
          <X size={24} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        
        {/* Avatar Section */}
        <div className="flex flex-col items-center justify-center space-y-4">
            <div className="relative group">
                <div className={`w-32 h-32 rounded-full border-4 border-slate-100 shadow-lg flex items-center justify-center overflow-hidden bg-slate-200 text-slate-400 ${!formData.avatar && 'text-5xl font-bold'}`}>
                    {formData.avatar ? (
                        <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                        <span>{formData.name.charAt(0)}</span>
                    )}
                </div>
                <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 bg-indigo-600 text-white p-2 rounded-full shadow-md hover:bg-indigo-700 transition-colors"
                    title="Cambiar Foto"
                >
                    <Camera size={18} />
                </button>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleImageUpload}
                />
            </div>
            <p className="text-xs text-slate-500">Haga clic en la cámara para subir una foto nueva.</p>
        </div>

        <div className="space-y-4">
            <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Nombre Completo</label>
                <div className="relative">
                    <UserIcon className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input 
                        type="text" 
                        required
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>

            <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Correo Electrónico</label>
                <div className="relative">
                    <Mail className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input 
                        type="email" 
                        required
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>

            <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Contraseña</label>
                <div className="relative">
                    <Lock className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input 
                        type="password" 
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                        placeholder="Dejar en blanco para no cambiar"
                    />
                </div>
                <p className="text-[10px] text-slate-400 mt-1 ml-1">Para entornos de prueba, la contraseña es visible.</p>
            </div>
            
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <p className="text-xs text-slate-500">
                    <strong>Rol de Usuario:</strong> <span className="uppercase font-bold text-slate-700">{user.role}</span>
                </p>
                <p className="text-[10px] text-slate-400 mt-1">El rol no puede ser modificado desde esta pantalla. Contacte a un administrador.</p>
            </div>
        </div>

        <div className="pt-4 flex gap-3 border-t border-slate-100">
             <button 
               type="button"
               onClick={onCancel}
               disabled={saving}
               className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
             >
               Cancelar
             </button>
             <button 
               type="submit"
               disabled={saving}
               className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 flex items-center justify-center gap-2"
             >
               {saving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
               {saving ? 'Guardando...' : 'Guardar Cambios'}
             </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileSettings;
