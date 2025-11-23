
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import LoanList from './components/LoanList';
import ClientList from './components/ClientList';
import NewLoanForm from './components/NewLoanForm';
import ClientForm from './components/ClientForm';
import ClientHistory from './components/ClientHistory';
import PaymentForm from './components/PaymentForm';
import PaymentEditor from './components/PaymentEditor';
import Reports from './components/Reports';
import CreditAnalysis from './components/CreditAnalysis';
import Login from './components/Login';
import SecurityPanel from './components/SecurityPanel';
import ContractConfig from './components/ContractConfig';
import CategoryConfig from './components/CategoryConfig';
import ProfileSettings from './components/ProfileSettings';
import { ViewState, Loan, Client, LoanStatus, Payment, User, ContractTemplate, ClientCategory, CreditAnalysisResult, CreditAnalysisLog } from './types';
import { MOCK_CLIENTS, MOCK_LOANS, DEFAULT_CONTRACT_TEMPLATE, MOCK_CATEGORIES } from './constants';
import { logger } from './services/securityService';
import { Menu, Clock } from 'lucide-react';
import { generateLegalContract } from './services/pdfService';
import { parseClientsExcel, parseLoansExcel } from './services/excelService';

const App: React.FC = () => {
  // Auth & User State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([
      { id: 'u1', name: 'Carlos Admin', email: 'admin@labarba.com', role: 'ADMIN', isActive: true, password: '123' },
      { id: 'u2', name: 'Ana Gerente', email: 'ana@labarba.com', role: 'MANAGER', isActive: true, password: '123' },
      { id: 'u3', name: 'Pedro Cobrador', email: 'pedro@labarba.com', role: 'COLLECTOR', isActive: true, password: '123' },
  ]);

  const [currentView, setCurrentView] = useState<ViewState>('login');
  const [loans, setLoans] = useState<Loan[]>(MOCK_LOANS);
  const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
  const [categories, setCategories] = useState<ClientCategory[]>(MOCK_CATEGORIES);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [contractTemplate, setContractTemplate] = useState<ContractTemplate>(DEFAULT_CONTRACT_TEMPLATE);

  // Selection State
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  
  // Navigation Filters
  const [loanListFilter, setLoanListFilter] = useState<LoanStatus | 'ALL'>('ALL');

  // --- CLOCK STATE ---
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- AUTO LOGOUT & AUDIT LOGIC ---
  const idleTimerRef = useRef<number | null>(null);
  const TIMEOUT_MS = 5 * 60 * 1000; // 5 Minutes

  const handleLogout = useCallback((reason: string = 'Cierre de sesión de usuario') => {
    if (currentUser) {
        logger.log(currentUser, 'LOGOUT', reason);
    }
    setCurrentUser(null);
    setCurrentView('login');
  }, [currentUser]);

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (currentUser) {
        idleTimerRef.current = window.setTimeout(() => {
            handleLogout('SESSION_TIMEOUT: Cierre automático por inactividad');
        }, TIMEOUT_MS);
    }
  }, [currentUser, handleLogout]);

  useEffect(() => {
    if (!currentUser) return;
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    const handleActivity = () => resetIdleTimer();
    events.forEach(event => document.addEventListener(event, handleActivity));
    resetIdleTimer();
    return () => {
        events.forEach(event => document.removeEventListener(event, handleActivity));
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [currentUser, resetIdleTimer]);

  useEffect(() => {
    if (!currentUser) {
        setCurrentView('login');
    } else {
        if(currentView === 'login') handleNavigate('dashboard');
    }
  }, [currentUser]);

  // --- Actions ---

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    logger.log(user, 'LOGIN', 'Inicio de sesión exitoso');
  };

  const handleNavigate = (view: ViewState, filter?: any) => {
      if (currentUser && currentView !== view) {
          logger.log(currentUser, 'NAVIGATE', `Navegación a vista: ${view}`, 'INFO');
      }
      if (view === 'loans' && filter) {
        setLoanListFilter(filter);
      } else if (view === 'loans') {
        setLoanListFilter('ALL');
      }
      setCurrentView(view);
      setSidebarOpen(false);
  };

  const handleLogAction = (action: string, detail: string) => {
      if (currentUser) {
          logger.log(currentUser, action, detail, 'INFO');
      }
  };

  const handleUpdateUser = (updatedUser: User) => {
      setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
      if(currentUser?.id === updatedUser.id) setCurrentUser(updatedUser);
  };

  const handleAddUser = (newUser: User) => {
      setUsers([...users, newUser]);
  };

  const handleUpdateTemplate = (newTemplate: ContractTemplate) => {
      setContractTemplate(newTemplate);
      if(currentUser) logger.log(currentUser, 'CONTRACT_UPDATE', 'Plantilla de contrato actualizada', 'WARNING');
      handleNavigate('dashboard');
  };

  const handleDownloadContract = (loan: Loan) => {
      const client = clients.find(c => c.id === loan.clientId);
      if (client) {
          generateLegalContract(loan, client, contractTemplate);
      }
  };

  const handleCreateLoan = (loan: Loan) => {
    setLoans([loan, ...loans]);
    handleNavigate('loans');
    if (currentUser) logger.log(currentUser, 'CREATE_LOAN', `Nuevo préstamo creado ID: ${loan.id} para Cliente ${loan.clientId}`);
  };

  const handleSaveClient = (client: Client) => {
    const exists = clients.some(c => c.id === client.id);
    if (exists) {
      setClients(clients.map(c => c.id === client.id ? client : c));
      if (currentUser) logger.log(currentUser, 'UPDATE_CLIENT', `Cliente actualizado: ${client.name}`);
    } else {
      setClients([...clients, client]);
      if (currentUser) logger.log(currentUser, 'CREATE_CLIENT', `Cliente nuevo: ${client.name}`);
    }
    handleNavigate('clients');
    setSelectedClient(null);
  };

  const handleDeleteClient = (client: Client) => {
    if (currentUser?.role !== 'ADMIN') {
        alert("Acceso Denegado: Solo administradores pueden eliminar registros.");
        logger.log(currentUser!, 'DELETE_ATTEMPT', `Intento no autorizado de eliminar cliente ${client.name}`, 'WARNING');
        return;
    }
    const hasActiveLoans = loans.some(l => l.clientId === client.id && (l.status === LoanStatus.ACTIVE || l.status === LoanStatus.OVERDUE));
    if (hasActiveLoans) {
      alert(`No se puede eliminar a ${client.name} porque tiene préstamos activos o vencidos. Debe liquidarlos primero.`);
      return;
    }
    if (window.confirm(`¿Está seguro que desea eliminar a ${client.name}? Esta acción no se puede deshacer.`)) {
      setClients(clients.filter(c => c.id !== client.id));
      logger.log(currentUser, 'DELETE_CLIENT', `Cliente eliminado: ${client.name}`, 'CRITICAL');
    }
  };

  // --- Import Handlers ---
  const handleImportClients = async (file: File) => {
      try {
          const newClients = await parseClientsExcel(file);
          // Prevent duplicates by ID
          const existingIds = new Set(clients.map(c => c.id));
          const uniqueNewClients = newClients.filter(c => !existingIds.has(c.id));
          
          if (uniqueNewClients.length === 0) {
              alert("Todos los clientes en el archivo ya existen (IDs duplicados).");
              return;
          }

          setClients([...clients, ...uniqueNewClients]);
          if(currentUser) logger.log(currentUser, 'IMPORT_CLIENTS', `Importación masiva: ${uniqueNewClients.length} clientes agregados.`);
          alert(`Importación exitosa: ${uniqueNewClients.length} clientes nuevos.`);
      } catch (e) {
          console.error(e);
          alert("Error al procesar el archivo Excel. Verifique el formato.");
      }
  };

  const handleImportLoans = async (file: File) => {
      try {
          const newLoans = await parseLoansExcel(file);
          
          // Validate that clients exist
          const validLoans = newLoans.filter(l => clients.some(c => c.id === l.clientId));
          const invalidCount = newLoans.length - validLoans.length;

          if (validLoans.length === 0) {
              alert("No se pudieron importar préstamos. Verifique que los ID_Cliente en el Excel coincidan con clientes existentes.");
              return;
          }

          setLoans([...loans, ...validLoans]);
          if(currentUser) logger.log(currentUser, 'IMPORT_LOANS', `Importación masiva: ${validLoans.length} préstamos agregados.`);
          
          let msg = `Se importaron ${validLoans.length} préstamos exitosamente.`;
          if (invalidCount > 0) msg += `\n${invalidCount} préstamos ignorados porque el Cliente no existe.`;
          alert(msg);

      } catch (e) {
          console.error(e);
          alert("Error al procesar el archivo Excel. Verifique el formato.");
      }
  };

  // --- Category Management ---
  const handleSaveCategory = (category: ClientCategory) => {
    const exists = categories.some(c => c.id === category.id);
    if (exists) {
        setCategories(categories.map(c => c.id === category.id ? category : c));
    } else {
        setCategories([...categories, category]);
    }
  };

  const handleDeleteCategory = (id: string) => {
    const inUse = clients.some(c => c.categoryId === id);
    if(inUse) {
        alert("No se puede eliminar esta categoría porque está asignada a uno o más clientes.");
        return;
    }
    setCategories(categories.filter(c => c.id !== id));
  };

  const handleRecordRiskAnalysis = (
    clientId: string, 
    result: CreditAnalysisResult, 
    inputs: { expenses: number },
    decision: 'APPROVED' | 'REJECTED' | 'PENDING' = 'PENDING'
  ) => {
      const log: CreditAnalysisLog = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          score: result.score,
          riskLevel: result.riskLevel,
          maxApprovedAmount: result.maxApprovedAmount,
          probabilityOfDefault: result.probabilityOfDefault,
          performedBy: currentUser?.name || 'Sistema',
          monthlyExpensesInput: inputs.expenses,
          decision: decision,
          decisionDate: new Date().toISOString()
      };

      setClients(prevClients => prevClients.map(c => {
          if (c.id === clientId) {
              return {
                  ...c,
                  creditAnalysisHistory: [...(c.creditAnalysisHistory || []), log]
              };
          }
          return c;
      }));

      if(currentUser) logger.log(currentUser, 'RISK_ANALYSIS', `Consulta central de riesgo: Cliente ${clientId}. Resultado: ${result.riskLevel}. Decisión: ${decision}`);
  };

  const handleRegisterPayment = (loanId: string, amount: number, date: string, note: string, breakdown: Payment['breakdown']) => {
    const loanIndex = loans.findIndex(l => l.id === loanId);
    if (loanIndex === -1) return;
    const updatedLoans = [...loans];
    const loan = updatedLoans[loanIndex];
    const newTotalPaid = loan.totalPaid + amount;
    const totalDue = loan.amount * (1 + loan.interestRate / 100);
    
    let newStatus = loan.status;
    if (newTotalPaid >= totalDue - 1) { 
      newStatus = LoanStatus.PAID;
    } else if (loan.status === LoanStatus.OVERDUE) {
       if(newTotalPaid > totalDue * 0.9) newStatus = LoanStatus.ACTIVE;
    }

    const newPayment: Payment = {
      id: Date.now().toString(),
      loanId,
      date,
      amount,
      note,
      breakdown
    };

    updatedLoans[loanIndex] = {
      ...loan,
      totalPaid: newTotalPaid,
      status: newStatus,
      payments: [...(loan.payments || []), newPayment]
    };

    setLoans(updatedLoans);
    if(currentUser) logger.log(currentUser, 'PAYMENT', `Pago registrado: ${amount} en préstamo ${loanId}`);
    handleNavigate('loans');
    setSelectedLoan(null);
  };

  const handleEditPaymentOpen = (loan: Loan, payment: Payment) => {
    setSelectedLoan(loan);
    setEditingPayment(payment);
  };

  const handleUpdatePayment = (paymentId: string, updatedFields: Partial<Payment>) => {
      if (!selectedLoan || !editingPayment) return;
      
      const loanIndex = loans.findIndex(l => l.id === selectedLoan.id);
      if (loanIndex === -1) return;

      const updatedLoans = [...loans];
      const loan = updatedLoans[loanIndex];

      // Calculate old amount to adjust total
      const oldAmount = editingPayment.amount;
      const newAmount = updatedFields.amount ?? oldAmount;
      const diff = newAmount - oldAmount;

      const updatedPayments = loan.payments.map(p => 
        p.id === paymentId ? { ...p, ...updatedFields } : p
      );

      const newTotalPaid = loan.totalPaid + diff;
      
      // Basic status re-check
      const totalDue = loan.amount * (1 + loan.interestRate / 100);
      let newStatus = loan.status;
      if (newTotalPaid >= totalDue - 1) newStatus = LoanStatus.PAID;

      updatedLoans[loanIndex] = {
          ...loan,
          payments: updatedPayments,
          totalPaid: newTotalPaid,
          status: newStatus
      };

      setLoans(updatedLoans);
      if(currentUser) logger.log(currentUser, 'PAYMENT_UPDATE', `Pago modificado ID:${paymentId}. Nuevo monto: ${newAmount}`, 'WARNING');
      
      setEditingPayment(null);
      setSelectedLoan(null);
  };

  const handleRestoreData = (data: {clients: Client[], loans: Loan[]}) => {
    setClients(data.clients);
    setLoans(data.loans);
  };

  // --- Render Helpers ---

  const formatTime = (date: Date) => date.toLocaleTimeString('es-NI', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formatDate = (date: Date) => date.toLocaleDateString('es-NI', { weekday: 'long', day: 'numeric', month: 'short' });

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard loans={loans} clientCount={clients.length} clients={clients} onNavigate={handleNavigate} />;
      case 'loans':
        return (
            <LoanListMockWrapper 
                loans={loans} 
                clients={clients} 
                onRegisterPayment={(l: Loan) => { setSelectedLoan(l); handleNavigate('register-payment'); }} 
                initialFilter={loanListFilter} 
                onDownloadContract={handleDownloadContract}
                onLogAction={handleLogAction}
                onImport={handleImportLoans}
            />
        );
      case 'clients':
        return (
          <ClientList 
            clients={clients} 
            loans={loans} // Passed for status filtering
            categories={categories}
            onEdit={(c) => { setSelectedClient(c); handleNavigate('client-form'); }} 
            onViewHistory={(c) => { setSelectedClient(c); handleNavigate('client-history'); }} 
            onDelete={handleDeleteClient}
            onAdd={() => { setSelectedClient(null); handleNavigate('client-form'); }}
            onImport={handleImportClients}
          />
        );
      case 'client-form':
        return <ClientForm initialData={selectedClient || undefined} categories={categories} onSave={handleSaveClient} onCancel={() => handleNavigate('clients')} />;
      case 'client-history':
        if (!selectedClient) return <div>No Client Selected</div>;
        return (
          <ClientHistory 
            client={selectedClient} 
            loans={loans} 
            currentUser={currentUser!}
            onBack={() => handleNavigate('clients')} 
            onEditPayment={handleEditPaymentOpen}
          />
        );
      case 'categories':
          return <CategoryConfig categories={categories} onSave={handleSaveCategory} onDelete={handleDeleteCategory} onCancel={() => handleNavigate('clients')} />;
      case 'new-loan':
        return <NewLoanForm clients={clients} onSave={handleCreateLoan} onCancel={() => handleNavigate('loans')} />;
      case 'register-payment':
        if (!selectedLoan) return <div>No Loan Selected</div>;
        const loanClient = clients.find(c => c.id === selectedLoan.clientId);
        if (!loanClient) return <div>Client not found</div>;
        return <PaymentForm loan={selectedLoan} client={loanClient} onSave={handleRegisterPayment} onCancel={() => handleNavigate('loans')} />;
      case 'reports':
        return <Reports loans={loans} clients={clients} onLogAction={handleLogAction} />;
      case 'risk-analysis':
        return <CreditAnalysis clients={clients} currentUser={currentUser!} onRecordAnalysis={handleRecordRiskAnalysis} onCancel={() => handleNavigate('dashboard')} />;
      case 'security':
        return <SecurityPanel currentUser={currentUser!} clients={clients} loans={loans} onRestore={handleRestoreData} users={users} onUpdateUser={handleUpdateUser} onAddUser={handleAddUser}/>;
      case 'contract-config':
          return <ContractConfig template={contractTemplate} onSave={handleUpdateTemplate} onCancel={() => handleNavigate('dashboard')}/>;
      case 'profile-settings':
          return <ProfileSettings user={currentUser!} onSave={handleUpdateUser} onCancel={() => handleNavigate('dashboard')}/>;
      default:
        return <Dashboard loans={loans} clientCount={clients.length} clients={clients} onNavigate={handleNavigate} />;
    }
  };

  const getHeaderTitle = () => {
    switch (currentView) {
      case 'dashboard': return 'Panel Principal';
      case 'loans': return 'Gestión de Préstamos';
      case 'clients': return 'Directorio de Clientes';
      case 'client-form': return selectedClient ? 'Editar Cliente' : 'Nuevo Cliente';
      case 'client-history': return 'Historial del Cliente';
      case 'categories': return 'Categorías de Clientes';
      case 'new-loan': return 'Nueva Solicitud';
      case 'register-payment': return 'Registrar Pago';
      case 'reports': return 'Reportes y Análisis';
      case 'risk-analysis': return 'Central de Riesgos';
      case 'security': return 'Seguridad y Usuarios';
      case 'contract-config': return 'Configuración de Contratos';
      case 'profile-settings': return 'Mi Perfil';
      default: return '';
    }
  };

  if (!currentUser) return <Login users={users} onLogin={handleLogin} />;

  return (
    <div className="h-screen bg-slate-100 flex overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Static Height */}
      <div className={`fixed inset-y-0 left-0 z-30 h-full transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static flex-shrink-0 flex`}>
         <Sidebar 
            currentView={currentView} 
            onChangeView={(view) => handleNavigate(view)}
            currentUser={currentUser}
            onLogout={() => handleLogout()}
         />
      </div>

      {/* Main Content - Flex Column */}
      <div className="flex-1 flex flex-col h-full overflow-hidden w-full">
        {/* Header - Fixed Top */}
        <header className="bg-white border-b border-slate-200 flex-shrink-0 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-4">
            <button 
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-bold text-slate-800 truncate">{getHeaderTitle()}</h1>
          </div>

          <div className="flex items-center gap-6">
             {/* System Clock */}
             <div className="hidden md:flex flex-col items-end text-slate-600">
                <div className="flex items-center gap-2 font-mono font-bold text-lg leading-none text-slate-700">
                    <Clock size={16} className="text-amber-500"/>
                    {formatTime(currentTime)}
                </div>
                <div className="text-[10px] uppercase font-medium tracking-wide">
                    {formatDate(currentTime)}
                </div>
             </div>

             <div className="h-8 w-px bg-slate-200 hidden md:block"></div>

             {/* User & Secure Badge */}
             <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleNavigate('profile-settings')}>
                 <div className="text-right hidden sm:block">
                     <p className="text-sm font-bold text-slate-800">{currentUser.name}</p>
                     <div className="flex items-center gap-1 justify-end">
                         <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                         <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider">Sistema Seguro</p>
                     </div>
                 </div>
                 {currentUser.avatar ? (
                     <img src={currentUser.avatar} alt="Profile" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-md"/>
                 ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-md border-2 border-white ${
                        currentUser.role === 'ADMIN' ? 'bg-amber-600' : 'bg-indigo-600'
                    }`}>
                        {currentUser.name.charAt(0)}
                    </div>
                 )}
             </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-100 custom-scrollbar">
          <div className="max-w-7xl mx-auto pb-10">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Editing Payment Modal */}
      {editingPayment && selectedLoan && (
          <PaymentEditor 
             payment={editingPayment} 
             loan={selectedLoan} 
             onSave={handleUpdatePayment} 
             onCancel={() => { setEditingPayment(null); setSelectedLoan(null); }}
          />
      )}
    </div>
  );
};

const LoanListMockWrapper = ({ loans, clients, initialFilter, onRegisterPayment, onDownloadContract, onLogAction, onImport }: any) => {
    return <LoanList loans={loans} clients={clients} initialFilter={initialFilter} onRegisterPayment={onRegisterPayment} onDownloadContract={onDownloadContract} onLogAction={onLogAction} onImport={onImport}/>
};

export default App;
