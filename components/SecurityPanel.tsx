
import React, { useState, useEffect } from 'react';
import { ActivityLog, Client, Loan, User, UserRole } from '../types';
import { logger, generateBackup, restoreBackup } from '../services/securityService';
import { generateAuditReport } from '../services/pdfService';
import { Shield, Download, Upload, Activity, AlertTriangle, Search, FileText, Lock, Users, Plus, Edit, UserX, Check, X, Key, Calendar, FileSpreadsheet } from 'lucide-react';

interface SecurityPanelProps {
  currentUser: User;
  users: User[];
  onUpdateUser: (user: User) => void;
  onAddUser: (user: User) => void;
  clients: Client[];
  loans: Loan[];
  onRestore: (data: {clients: Client[], loans: Loan[]}) => void;
}

const SecurityPanel: React.FC<SecurityPanelProps> = ({ currentUser, users, onUpdateUser, onAddUser, clients, loans, onRestore }) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filter, setFilter] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'backup' | 'logs'>('logs');

  // Audit Filter State
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // User Management State
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  useEffect(() => {
    setLogs(logger.getLogs());
  }, []);

  const handleBackup = () => {
    logger.log(currentUser, 'BACKUP_EXPORT', 'Exportación manual de base de datos encriptada', 'INFO');
    generateBackup(clients, loans);
    setLogs([...logger.getLogs()]); 
  };

  const handleFileRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("ADVERTENCIA: Restaurar un backup sobrescribirá todos los datos actuales. ¿Desea continuar?")) {
        return;
    }

    setRestoring(true);
    try {
        const data = await restoreBackup(file);
        if (data) {
            onRestore(data);
            logger.log(currentUser, 'BACKUP_RESTORE', `Restauración exitosa desde archivo: ${file.name}`, 'CRITICAL');
            alert("Sistema restaurado exitosamente.");
        }
    } catch (err) {
        alert("Error al restaurar: Archivo corrupto o contraseña incorrecta.");
        logger.log(currentUser, 'RESTORE_FAILED', `Intento fallido de restauración: ${file.name}`, 'WARNING');
    } finally {
        setRestoring(false);
        setLogs([...logger.getLogs()]);
    }
  };

  const handleSaveUser = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingUser) return;
      
      if (users.some(u => u.id === editingUser.id)) {
          onUpdateUser(editingUser);
          logger.log(currentUser, 'USER_UPDATE', `Usuario modificado: ${editingUser.name}`, 'WARNING');
      } else {
          onAddUser(editingUser);
          logger.log(currentUser, 'USER_CREATE', `Nuevo usuario creado: ${editingUser.name}`, 'WARNING');
      }
      setIsEditingUser(false);
      setEditingUser(null);
  };

  // Filter Logic
  const filteredLogs = logs.filter(l => {
    const matchesText = l.action.toLowerCase().includes(filter.toLowerCase()) || 
                        l.userName.toLowerCase().includes(filter.toLowerCase()) ||
                        l.details.toLowerCase().includes(filter.toLowerCase());
    
    const matchesUser = selectedUserFilter === 'ALL' || l.userId === selectedUserFilter;
    
    const logDate = new Date(l.timestamp).getTime();
    const start = startDate ? new Date(startDate).setHours(0,0,0,0) : 0;
    const end = endDate ? new Date(endDate).setHours(23,59,59,999) : Infinity;

    const matchesDate = logDate >= start && logDate <= end;

    return matchesText && matchesUser && matchesDate;
  });

  const handleExportPDF = () => {
      const filters = {
          user: selectedUserFilter === 'ALL' ? 'Todos' : users.find(u => u.id === selectedUserFilter)?.name,
          startDate,
          endDate
      };
      generateAuditReport(filteredLogs, filters);
      logger.log(currentUser, 'AUDIT_EXPORT_PDF', 'Reporte PDF generado', 'INFO');
  };

  const handleExportCSV = () => {
    const headers = ["ID,Fecha,Usuario,Accion,Severidad,Detalle"];
    const rows = filteredLogs.map(l => 
        `"${l.id}","${l.timestamp}","${l.userName}","${l.action}","${l.severity}","${l.details.replace(/"/g, '""')}"`
    );
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `audit_log_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    logger.log(currentUser, 'AUDIT_EXPORT_CSV', 'Reporte Excel/CSV generado', 'INFO');
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-xl shadow-lg p-6 text-white overflow-hidden relative">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
             <div>
                <h2 className="text-2xl font-bold flex items-center gap-3">
                    <Shield className="text-green-400" size={32} />
                    Centro de Seguridad
                </h2>
                <p className="text-slate-400 mt-1">Control de acceso, gestión de usuarios y respaldo de información.</p>
             </div>
             <div className="flex gap-2">
                 <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'logs' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Logs</button>
                 <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'users' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Usuarios</button>
                 <button onClick={() => setActiveTab('backup')} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'backup' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Backup</button>
             </div>
        </div>
      </div>

      {activeTab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Download className="text-indigo-600"/> Copias de Seguridad
                </h3>
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 mb-4">
                    <h4 className="font-semibold text-indigo-900">Exportar Base de Datos</h4>
                    <p className="text-xs text-indigo-700 mt-1 mb-3">Genera un archivo encriptado (.lbc) con toda la información.</p>
                    <button onClick={handleBackup} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 flex items-center gap-2">
                        <Download size={16}/> Descargar Backup Seguro
                    </button>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Upload className="text-slate-600"/> Restauración
                </h3>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-800">Restaurar Sistema</h4>
                    <p className="text-xs text-slate-500 mt-1 mb-3">Importar un archivo .lbc para recuperar datos.</p>
                    <label className={`cursor-pointer bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 flex items-center gap-2 w-fit ${restoring ? 'opacity-50 pointer-events-none' : ''}`}>
                        <Upload size={16}/> {restoring ? 'Procesando...' : 'Seleccionar Archivo'}
                        <input type="file" accept=".lbc" className="hidden" onChange={handleFileRestore} disabled={restoring} />
                    </label>
                </div>
            </div>
        </div>
      )}

      {activeTab === 'users' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2"><Users size={18}/> Gestión de Usuarios</h3>
                  <button 
                    onClick={() => {
                        setEditingUser({ id: Date.now().toString(), name: '', email: '', role: 'COLLECTOR', isActive: true, password: '123' });
                        setIsEditingUser(true);
                    }}
                    className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-700 flex items-center gap-1"
                  >
                      <Plus size={16}/> Crear Usuario
                  </button>
              </div>
              
              {isEditingUser && editingUser ? (
                  <div className="p-6 border-b border-slate-200 bg-indigo-50/50">
                      <form onSubmit={handleSaveUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                              <label className="block text-sm font-medium text-slate-700">Nombre</label>
                              <input type="text" required value={editingUser.name} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="w-full p-2 border rounded"/>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700">Email</label>
                              <input type="email" required value={editingUser.email} onChange={e => setEditingUser({...editingUser, email: e.target.value})} className="w-full p-2 border rounded"/>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700">Rol</label>
                              <select value={editingUser.role} onChange={e => setEditingUser({...editingUser, role: e.target.value as UserRole})} className="w-full p-2 border rounded">
                                  <option value="ADMIN">ADMINISTRADOR</option>
                                  <option value="MANAGER">GERENTE</option>
                                  <option value="COLLECTOR">COBRADOR</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700">Contraseña (Mock)</label>
                              <input type="text" value={editingUser.password || ''} onChange={e => setEditingUser({...editingUser, password: e.target.value})} className="w-full p-2 border rounded"/>
                          </div>
                          <div className="md:col-span-2 flex items-center gap-2 pt-2">
                             <input type="checkbox" checked={editingUser.isActive} onChange={e => setEditingUser({...editingUser, isActive: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded" />
                             <span className="text-sm text-slate-700 font-medium">Usuario Activo (Habilitar Acceso)</span>
                          </div>
                          <div className="md:col-span-2 flex gap-2 justify-end mt-2">
                              <button type="button" onClick={() => setIsEditingUser(false)} className="px-4 py-2 text-slate-600 bg-white border rounded">Cancelar</button>
                              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">Guardar Usuario</button>
                          </div>
                      </form>
                  </div>
              ) : null}

              <div className="overflow-x-auto">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold">
                          <tr>
                              <th className="px-6 py-3">Usuario</th>
                              <th className="px-6 py-3">Rol</th>
                              <th className="px-6 py-3">Email</th>
                              <th className="px-6 py-3">Estado</th>
                              <th className="px-6 py-3 text-right">Acciones</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {users.map(u => (
                              <tr key={u.id} className="hover:bg-slate-50">
                                  <td className="px-6 py-3 font-medium text-slate-900">{u.name}</td>
                                  <td className="px-6 py-3">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                                          u.role === 'MANAGER' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                                      }`}>{u.role}</span>
                                  </td>
                                  <td className="px-6 py-3 text-slate-500 text-sm">{u.email}</td>
                                  <td className="px-6 py-3">
                                      {u.isActive ? (
                                          <span className="flex items-center gap-1 text-green-600 text-xs font-bold"><Check size={12}/> Activo</span>
                                      ) : (
                                          <span className="flex items-center gap-1 text-red-500 text-xs font-bold"><UserX size={12}/> Inhabilitado</span>
                                      )}
                                  </td>
                                  <td className="px-6 py-3 text-right">
                                      <button onClick={() => { setEditingUser(u); setIsEditingUser(true); }} className="text-slate-400 hover:text-indigo-600 p-1">
                                          <Edit size={16}/>
                                      </button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
            {/* Filter Controls */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
                <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
                    {/* User Select */}
                    <div className="relative min-w-[200px]">
                        <Users className="absolute left-3 top-2.5 text-slate-400" size={16}/>
                        <select 
                            value={selectedUserFilter} 
                            onChange={(e) => setSelectedUserFilter(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                            <option value="ALL">Todos los Usuarios</option>
                            {users.map(u => (
                                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                            ))}
                        </select>
                    </div>

                    {/* Date Pickers */}
                    <div className="flex gap-2">
                        <div className="relative">
                            <input 
                                type="date" 
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="pl-3 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                                placeholder="Desde"
                            />
                        </div>
                        <span className="self-center text-slate-400">-</span>
                        <div className="relative">
                            <input 
                                type="date" 
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="pl-3 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                                placeholder="Hasta"
                            />
                        </div>
                    </div>
                    
                    {/* Search Text */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input type="text" placeholder="Buscar texto..." value={filter} onChange={(e) => setFilter(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"/>
                    </div>
                </div>

                {/* Export Buttons */}
                <div className="flex gap-2 w-full xl:w-auto">
                    <button 
                        onClick={handleExportPDF}
                        disabled={filteredLogs.length === 0}
                        className="flex-1 xl:flex-none px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                    >
                        <FileText size={16} className="text-red-500"/> PDF
                    </button>
                    <button 
                         onClick={handleExportCSV}
                         disabled={filteredLogs.length === 0}
                         className="flex-1 xl:flex-none px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                    >
                        <FileSpreadsheet size={16} className="text-green-600"/> Excel
                    </button>
                </div>
            </div>

            <div className="max-h-[500px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold sticky top-0 z-10">
                        <tr>
                            <th className="px-6 py-3">Severidad</th>
                            <th className="px-6 py-3">Fecha</th>
                            <th className="px-6 py-3">Usuario</th>
                            <th className="px-6 py-3">Acción</th>
                            <th className="px-6 py-3">Detalle</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredLogs.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                    No se encontraron registros con los filtros seleccionados.
                                </td>
                            </tr>
                        ) : (
                            filteredLogs.map(log => (
                                <tr key={log.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-3">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' : log.severity === 'WARNING' ? 'bg-orange-100 text-orange-700' : 'bg-blue-50 text-blue-600'}`}>{log.severity}</span>
                                    </td>
                                    <td className="px-6 py-3 text-slate-500 font-mono text-xs">{new Date(log.timestamp).toLocaleString('es-NI')}</td>
                                    <td className="px-6 py-3 font-medium text-slate-900">{log.userName}</td>
                                    <td className="px-6 py-3 text-slate-700 font-medium">{log.action}</td>
                                    <td className="px-6 py-3 text-slate-500 truncate max-w-xs" title={log.details}>{log.details}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between">
                <span>Mostrando {filteredLogs.length} de {logs.length} registros</span>
            </div>
        </div>
      )}
    </div>
  );
};

export default SecurityPanel;
