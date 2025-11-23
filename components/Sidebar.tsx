
import React from 'react';
import { LayoutDashboard, Users, Banknote, PlusCircle, LogOut, FileText, ShieldCheck, Crown, Lock, FileCog, Tag, ChevronLeft, ChevronRight } from 'lucide-react';
import { ViewState, User } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  currentUser: User;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, currentUser, onLogout }) => {
  const [collapsed, setCollapsed] = React.useState(false);

  // RBAC: Filter menu items based on Role
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'COLLECTOR'] },
    { id: 'risk-analysis', label: 'Central de Riesgo', icon: ShieldCheck, roles: ['ADMIN', 'MANAGER'] },
    { id: 'clients', label: 'Clientes', icon: Users, roles: ['ADMIN', 'MANAGER', 'COLLECTOR'] },
    { id: 'categories', label: 'Categorías', icon: Tag, roles: ['ADMIN', 'MANAGER'] },
    { id: 'loans', label: 'Préstamos', icon: Banknote, roles: ['ADMIN', 'MANAGER', 'COLLECTOR'] },
    { id: 'new-loan', label: 'Nuevo Préstamo', icon: PlusCircle, roles: ['ADMIN', 'MANAGER'] },
    { id: 'reports', label: 'Reportes', icon: FileText, roles: ['ADMIN', 'MANAGER'] },
    { id: 'security', label: 'Seguridad', icon: Lock, roles: ['ADMIN'] },
    { id: 'contract-config', label: 'Contratos', icon: FileCog, roles: ['ADMIN'] },
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(currentUser.role));

  return (
    <div className={`flex flex-col bg-slate-900 text-white h-full border-r border-slate-800 transition-all duration-300 ${collapsed ? 'w-16' : 'w-56'}`}>
      
      {/* Header / Logo */}
      <div className={`p-3 border-b border-slate-800 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
         {!collapsed && (
            <div className="overflow-hidden">
                <h1 className="text-base font-bold text-amber-500 flex items-center gap-2 whitespace-nowrap">
                <Crown className="w-5 h-5 text-amber-400" />
                La Barba
                </h1>
                <p className="text-[9px] text-slate-400 uppercase tracking-wider ml-7 font-semibold">Crédito & Finanzas</p>
            </div>
         )}
         {collapsed && <Crown className="w-6 h-6 text-amber-400" />}
      </div>

      <button 
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-12 bg-amber-500 text-slate-900 rounded-full p-0.5 shadow-md hover:bg-amber-400 transition-colors z-50 border border-slate-800 hidden md:flex items-center justify-center"
      >
        {collapsed ? <ChevronRight size={12}/> : <ChevronLeft size={12}/>}
      </button>

      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto custom-scrollbar">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          // Check if the current view starts with the menu item id
          const isActive = currentView === item.id || (item.id === 'clients' && currentView.startsWith('client'));
          
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id as ViewState)}
              title={collapsed ? item.label : ''}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 group ${
                isActive
                  ? 'bg-amber-600 text-white shadow-lg'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon size={20} className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
              {!collapsed && <span className="font-medium text-xs truncate">{item.label}</span>}
              
              {collapsed && (
                <div className="absolute left-14 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap border border-slate-700 shadow-xl ml-2">
                    {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 flex-shrink-0">
        <button 
            onClick={onLogout}
            className={`flex items-center gap-3 text-slate-400 hover:text-red-400 transition-colors px-2 py-2 w-full ${collapsed ? 'justify-center' : ''}`}
            title="Cerrar Sesión"
        >
          <LogOut size={18} />
          {!collapsed && <span className="text-xs font-medium">Salir</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
