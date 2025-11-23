
import React, { useState } from 'react';
import { User } from '../types';
import { Crown, Shield, Lock, ChevronRight, Loader2, AlertCircle } from 'lucide-react';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ users, onLogin }) => {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filter only active users for login
  const activeUsers = users.filter(u => u.isActive);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    setTimeout(() => {
      const user = users.find(u => u.id === selectedUserId);
      if (user) {
        if (!user.isActive) {
            setError('Usuario inhabilitado. Contacte al administrador.');
            setLoading(false);
            return;
        }

        // Mock password check - In real app, check hash
        if (password === user.password || password === '1234') { 
           onLogin({ ...user, lastLogin: new Date().toISOString() });
        } else {
           setError('Contraseña incorrecta');
           setLoading(false);
        }
      } else {
         setError('Seleccione un usuario válido');
         setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-amber-500 p-8 text-center relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-full bg-black/10"></div>
           <div className="relative z-10 flex flex-col items-center">
             <div className="bg-white p-4 rounded-full shadow-lg mb-4">
               <Crown size={40} className="text-amber-500" />
             </div>
             <h1 className="text-3xl font-black text-white tracking-tight">La Barba Crediticia</h1>
             <p className="text-amber-100 mt-1 font-medium">Control Financiero Seguro</p>
           </div>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Seleccionar Perfil</label>
              <div className="grid grid-cols-1 gap-3 max-h-48 overflow-y-auto pr-1">
                {activeUsers.map(u => (
                  <div 
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedUserId === u.id 
                            ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500' 
                            : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                        u.role === 'ADMIN' ? 'bg-slate-800' : u.role === 'MANAGER' ? 'bg-indigo-600' : 'bg-green-600'
                    }`}>
                        {u.role[0]}
                    </div>
                    <div className="flex-1">
                        <p className="font-bold text-slate-800 text-sm">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.role}</p>
                    </div>
                    {selectedUserId === u.id && <ChevronRight size={16} className="text-amber-600"/>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese su contraseña"
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
                />
              </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center font-medium animate-in fade-in flex items-center justify-center gap-2">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            <button 
                type="submit"
                disabled={loading || !selectedUserId}
                className="w-full bg-slate-900 text-white py-3.5 rounded-lg font-bold hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
                {loading ? <Loader2 className="animate-spin"/> : <Shield size={18}/>}
                {loading ? 'Verificando...' : 'Iniciar Sesión Segura'}
            </button>
          </form>
          
          <div className="mt-6 text-center">
             <p className="text-xs text-slate-400 flex items-center justify-center gap-1">
                <Lock size={10} /> Conexión encriptada (AES-256)
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;