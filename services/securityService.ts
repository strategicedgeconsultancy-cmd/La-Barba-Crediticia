
import { ActivityLog, Client, Loan, User } from "../types";

// --- Mock Encryption Utilities ---
// In a real app, use crypto-js or Web Crypto API
export const encryptData = (data: string): string => {
  try {
    return btoa(unescape(encodeURIComponent(data))).split('').reverse().join('');
  } catch (e) {
    return data;
  }
};

export const decryptData = (data: string): string => {
  try {
    return decodeURIComponent(escape(atob(data.split('').reverse().join(''))));
  } catch (e) {
    return data;
  }
};

export const maskSensitiveData = (value: string | number, visibleChars = 2): string => {
  const str = String(value);
  if (str.length <= visibleChars) return str;
  return str.substring(0, visibleChars) + '*'.repeat(str.length - visibleChars);
};

// --- Audit Logger ---
class SecurityLogger {
  private logs: ActivityLog[] = [];

  log(user: User, action: string, details: string, severity: ActivityLog['severity'] = 'INFO') {
    const newLog: ActivityLog = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      userId: user.id,
      userName: user.name,
      action,
      details,
      severity,
      ip: '192.168.1.X' // Simulated IP
    };
    this.logs.unshift(newLog);
    
    // Simulate auto-save to local storage or backend
    console.log(`[SECURITY AUDIT] ${severity}: ${action} by ${user.name}`);
  }

  getLogs(): ActivityLog[] {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
  }
}

export const logger = new SecurityLogger();

// --- Backup System ---
export const generateBackup = (clients: Client[], loans: Loan[]) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const data = JSON.stringify({ clients, loans, exportedAt: timestamp });
  
  // Encrypt the backup
  const encrypted = encryptData(data);
  const fileContent = `LBC-SECURE-BACKUP|v1|${encrypted}`;
  
  const blob = new Blob([fileContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup_barba_crediticia_${timestamp}.lbc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const restoreBackup = async (file: File): Promise<{clients: Client[], loans: Loan[]} | null> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text.startsWith('LBC-SECURE-BACKUP|v1|')) {
            throw new Error("Invalid file format");
        }
        
        const encryptedPayload = text.split('|')[2];
        const decryptedJson = decryptData(encryptedPayload);
        const parsed = JSON.parse(decryptedJson);
        
        resolve({ clients: parsed.clients, loans: parsed.loans });
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsText(file);
  });
};
