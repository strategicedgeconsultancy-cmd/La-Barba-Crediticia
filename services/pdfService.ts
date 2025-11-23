
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Client, Loan, LoanStatus, Payment, ContractTemplate, ActivityLog } from "../types";

// Formatting helper for Nicaragua
const formatCurrency = (amount: number, currency: 'NIO' | 'USD' | string) => {
  return new Intl.NumberFormat('es-NI', {
    style: 'currency',
    currency: currency as string,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('es-NI', { year: 'numeric', month: 'long', day: 'numeric' });
};

// --- Header Generator ---
const addHeader = (doc: jsPDF, title: string, template?: ContractTemplate) => {
    const pageWidth = doc.internal.pageSize.width;
    const companyName = template?.companyName || "LA BARBA CREDITICIA";
    const companyAddress = template?.companyAddress || "Dirección: Managua, Nicaragua | Tel: +505 2222-0000";

    // Logo placeholder (Circle)
    doc.setFillColor(245, 158, 11); // Amber-500
    doc.circle(20, 20, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text("BC", 17, 22); // Crown Icon text equivalent

    // Company Name
    doc.setTextColor(30, 41, 59); // Slate-800
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text(companyName, 35, 20);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text("Soluciones Financieras a tu Medida", 35, 26);
    doc.text(companyAddress, 35, 31);

    // Line separator
    doc.setDrawColor(203, 213, 225);
    doc.line(14, 35, pageWidth - 14, 35);

    // Document Title
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(title, 14, 48);
    
    // Timestamp
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(148, 163, 184);
    doc.text(`Generado: ${new Date().toLocaleString('es-NI')}`, pageWidth - 14, 48, { align: 'right' });

    return 55; // Return Y position for next content
};

const addFooter = (doc: jsPDF, pageNumber: number, totalPages: number, customFooter?: string) => {
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Página ${pageNumber} de ${totalPages}`, pageWidth - 20, pageHeight - 10, { align: 'right' });
    
    const footerText = customFooter || "La Barba Crediticia - Sistema de Gestión Financiera";
    doc.text(footerText, 14, pageHeight - 10);
};

// --- 1. LEGAL CONTRACT (PAGARÉ) ---
export const generateLegalContract = (loan: Loan, client: Client, template: ContractTemplate) => {
    const doc = new jsPDF();
    let yPos = addHeader(doc, template.documentTitle, template);
    const pageWidth = doc.internal.pageSize.width;
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);

    // Legal Text
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    
    const amountText = formatCurrency(loan.amount, loan.currency);
    const totalWithInterest = formatCurrency(loan.amount * (1 + loan.interestRate/100), loan.currency);

    // Replace Variables
    let dynamicBody = template.bodyContent;
    const replacements: Record<string, string> = {
        '{CLIENT_NAME}': client.name.toUpperCase(),
        '{CLIENT_ID}': client.id,
        '{CLIENT_ADDRESS}': client.address,
        '{COMPANY_NAME}': template.companyName,
        '{AMOUNT}': amountText,
        '{CURRENCY}': loan.currency,
        '{INTEREST_RATE}': loan.interestRate.toString(),
        '{TERM}': loan.termMonths.toString(),
        '{START_DATE}': formatDate(loan.startDate),
        '{TOTAL_PAYMENT}': totalWithInterest,
        '{MORATORIUM_RATE}': loan.moratoriumRate.toString()
    };

    for (const [key, value] of Object.entries(replacements)) {
        dynamicBody = dynamicBody.split(key).join(value);
    }

    const splitText = doc.splitTextToSize(dynamicBody, contentWidth);
    doc.text(splitText, margin, yPos + 10);
    yPos += (splitText.length * 5) + 20;

    // Amortization Table
    doc.setFont("helvetica", "bold");
    doc.text("PLAN DE PAGOS (Tabla de Amortización)", margin, yPos);
    yPos += 5;

    const tableData = loan.schedule.map(row => [
        row.period,
        formatDate(row.dueDate || ''),
        formatCurrency(row.payment, loan.currency),
        formatCurrency(row.interest, loan.currency),
        formatCurrency(row.principal, loan.currency),
        formatCurrency(row.balance, loan.currency)
    ]);

    autoTable(doc, {
        startY: yPos,
        head: [['#', 'Fecha Venc.', 'Cuota Total', 'Interés', 'Capital', 'Saldo']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [245, 158, 11], textColor: 255 },
        styles: { fontSize: 8 },
    });

    // Signatures
    const finalY = (doc as any).lastAutoTable.finalY + 40;
    
    if (finalY > doc.internal.pageSize.height - 40) {
        doc.addPage();
        addHeader(doc, "", template);
    }

    const signY = finalY > doc.internal.pageSize.height - 40 ? 60 : finalY;

    doc.line(margin + 20, signY, margin + 80, signY);
    doc.text("Firma del Deudor (Cliente)", margin + 25, signY + 5);

    doc.line(pageWidth - 90, signY, pageWidth - 30, signY);
    doc.text(`Por ${template.companyName}`, pageWidth - 80, signY + 5);

    // Page numbering
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages, template.footerContent);
    }

    doc.save(`Contrato_${client.name.replace(/\s+/g, '_')}_${loan.id}.pdf`);
};

// --- 2. REPORTS ---

export const generateLoansReport = (loans: Loan[], clients: Client[]) => {
    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape
    addHeader(doc, "REPORTE GENERAL DE PRÉSTAMOS");

    // Calculate totals
    const totals = {
        NIO: { amount: 0, balance: 0, paid: 0 },
        USD: { amount: 0, balance: 0, paid: 0 }
    };

    const tableData = loans.map(l => {
        const client = clients.find(c => c.id === l.clientId);
        const totalDue = l.amount * (1 + l.interestRate/100);
        const balance = totalDue - l.totalPaid;
        
        // Sum totals
        if (l.currency === 'NIO') {
            totals.NIO.amount += l.amount;
            totals.NIO.paid += l.totalPaid;
            totals.NIO.balance += balance;
        } else {
            totals.USD.amount += l.amount;
            totals.USD.paid += l.totalPaid;
            totals.USD.balance += balance;
        }

        return [
            l.id,
            client?.name || 'N/A',
            formatCurrency(l.amount, l.currency),
            formatDate(l.startDate),
            `${l.interestRate}%`,
            l.termMonths,
            formatCurrency(l.totalPaid, l.currency),
            formatCurrency(balance, l.currency),
            l.status
        ];
    });

    autoTable(doc, {
        startY: 60,
        head: [['ID', 'Cliente', 'Monto Original', 'Inicio', 'Tasa', 'Meses', 'Pagado', 'Saldo', 'Estado']],
        body: tableData,
        foot: [
            ['TOTALES C$', '', formatCurrency(totals.NIO.amount, 'NIO'), '', '', '', formatCurrency(totals.NIO.paid, 'NIO'), formatCurrency(totals.NIO.balance, 'NIO'), ''],
            ['TOTALES $', '', formatCurrency(totals.USD.amount, 'USD'), '', '', '', formatCurrency(totals.USD.paid, 'USD'), formatCurrency(totals.USD.balance, 'USD'), '']
        ],
        headStyles: { fillColor: [30, 41, 59] },
        footStyles: { fillColor: [241, 245, 249], textColor: [0, 0, 0], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [241, 245, 249] }
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages);
    }

    doc.save(`Reporte_Prestamos_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const generatePaymentsReport = (loans: Loan[], clients: Client[]) => {
    const doc = new jsPDF();
    addHeader(doc, "REPORTE HISTÓRICO DE PAGOS");

    const totals = {
        NIO: 0,
        USD: 0
    };

    const allPayments = loans.flatMap(l => 
        (l.payments || []).map(p => {
             if (l.currency === 'NIO') totals.NIO += p.amount;
             else totals.USD += p.amount;

             return {
                ...p,
                clientName: clients.find(c => c.id === l.clientId)?.name || 'N/A',
                currency: l.currency
            };
        })
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const tableData = allPayments.map(p => [
        formatDate(p.date),
        p.clientName,
        formatCurrency(p.amount, p.currency),
        p.breakdown ? formatCurrency(p.breakdown.interest, p.currency) : '-',
        p.breakdown ? formatCurrency(p.breakdown.principal, p.currency) : '-',
        p.breakdown && p.breakdown.penalty > 0 ? formatCurrency(p.breakdown.penalty, p.currency) : '-',
        p.note || ''
    ]);

    autoTable(doc, {
        startY: 60,
        head: [['Fecha', 'Cliente', 'Monto Total', 'Interés', 'Capital', 'Mora', 'Nota']],
        body: tableData,
        foot: [
            ['', 'TOTAL RECAUDADO:', `C$ ${formatCurrency(totals.NIO, 'NIO')} | $ ${formatCurrency(totals.USD, 'USD')}`, '', '', '', '']
        ],
        headStyles: { fillColor: [16, 185, 129] }, // Green
        footStyles: { fillColor: [241, 245, 249], textColor: [0, 100, 0], fontStyle: 'bold' },
        styles: { fontSize: 8 }
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages);
    }

    doc.save(`Reporte_Pagos_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const generateClientsReport = (clients: Client[]) => {
    const doc = new jsPDF();
    addHeader(doc, "DIRECTORIO DE CLIENTES");

    const tableData = clients.map(c => [
        c.name,
        c.phone,
        c.email,
        c.address,
        formatCurrency(c.income, 'USD'), // Income stored in USD typically
        c.creditScore || 'N/A'
    ]);

    autoTable(doc, {
        startY: 60,
        head: [['Nombre', 'Teléfono', 'Email', 'Dirección', 'Ingresos', 'Score']],
        body: tableData,
        headStyles: { fillColor: [79, 70, 229] }, // Indigo
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages);
    }

    doc.save(`Reporte_Clientes_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const generateAuditReport = (logs: ActivityLog[], filters: {user?: string, startDate?: string, endDate?: string}) => {
    const doc = new jsPDF();
    addHeader(doc, "REGISTRO DE AUDITORÍA Y SEGURIDAD");

    doc.setFontSize(10);
    doc.setTextColor(100);
    const filterText = `Filtros: Usuario=${filters.user || 'TODOS'} | Desde=${filters.startDate || 'Inicio'} | Hasta=${filters.endDate || 'Actualidad'}`;
    doc.text(filterText, 14, 55);

    const tableData = logs.map(l => [
        new Date(l.timestamp).toLocaleString('es-NI'),
        l.userName,
        l.action,
        l.severity,
        l.details
    ]);

    autoTable(doc, {
        startY: 60,
        head: [['Fecha/Hora', 'Usuario', 'Acción', 'Nivel', 'Detalle']],
        body: tableData,
        headStyles: { fillColor: [51, 65, 85] }, // Slate-700
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
            0: { cellWidth: 35 },
            1: { cellWidth: 30 },
            2: { cellWidth: 30 },
            3: { cellWidth: 20 },
            4: { cellWidth: 'auto' }
        }
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages);
    }

    doc.save(`Audit_Log_${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`);
};

export const generateAmortizationSchedulePDF = (loan: Loan, client: Client) => {
    const doc = new jsPDF();
    addHeader(doc, `TABLA DE AMORTIZACIÓN - PRÉSTAMO #${loan.id}`);

    // Loan Info Header
    doc.setFontSize(10);
    doc.setTextColor(50);
    const infoY = 55;
    
    doc.setFont("helvetica", "bold");
    doc.text("Información del Cliente:", 14, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(client.name.toUpperCase(), 14, infoY + 5);
    doc.text(`ID: ${client.documentId || 'N/A'}`, 14, infoY + 10);

    doc.setFont("helvetica", "bold");
    doc.text("Detalles del Crédito:", 120, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(`Monto: ${formatCurrency(loan.amount, loan.currency)}`, 120, infoY + 5);
    doc.text(`Tasa: ${loan.interestRate}% Anual | Plazo: ${loan.termMonths} Meses`, 120, infoY + 10);
    doc.text(`Inicio: ${formatDate(loan.startDate)}`, 120, infoY + 15);

    const tableData = loan.schedule.map(row => [
        row.period,
        formatDate(row.dueDate || ''),
        formatCurrency(row.initialBalance || 0, loan.currency),
        formatCurrency(row.payment, loan.currency),
        formatCurrency(row.interest, loan.currency),
        formatCurrency(row.principal, loan.currency),
        formatCurrency(row.balance, loan.currency)
    ]);

    autoTable(doc, {
        startY: infoY + 25,
        head: [['#', 'Fecha', 'S. Inicial', 'Cuota', 'Interés', 'Capital', 'S. Final']],
        body: tableData,
        headStyles: { fillColor: [79, 70, 229] }, // Indigo
        styles: { fontSize: 9, halign: 'right' },
        columnStyles: {
            0: { halign: 'center' },
            1: { halign: 'center' }
        },
        foot: [
             ['', 'TOTALES:', 
              '',
              formatCurrency(loan.schedule.reduce((a,b)=>a+b.payment,0), loan.currency),
              formatCurrency(loan.schedule.reduce((a,b)=>a+b.interest,0), loan.currency),
              formatCurrency(loan.schedule.reduce((a,b)=>a+b.principal,0), loan.currency),
              ''
             ]
        ],
        footStyles: { fillColor: [241, 245, 249], textColor: [0,0,0], fontStyle: 'bold' }
    });

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(doc, i, totalPages);
    }

    doc.save(`Amortizacion_Prestamo_${loan.id}.pdf`);
};
