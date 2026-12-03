/**
 * Main Application Component
 * ระบบจัดการเรื่องร้องเรียนของลูกจ้างและติดตามกรอบระยะเวลาตามกฎหมายแรงงาน (กสร.)
 * รองรับกรอบเวลา 60 วัน (สีน้ำเงิน) และขยายเวลา 90 วัน (สีแดง)
 * แจ้งเตือนอีเมลอัตโนมัติ tossapol6868@gmail.com, บันทึกประวัติ และแนบไฟล์เอกสาร
 */

import React, { useState, useEffect, useRef } from 'react';
import { Complaint, ComplaintStatus, IN_PROGRESS_STAGE_LABELS, SystemUser, EmailDispatchLog } from './types/complaint';
import { 
  getStoredComplaints, 
  saveComplaints, 
  fetchServerComplaints,
  saveServerComplaints,
  getCurrentUser, 
  setCurrentUser
} from './services/storage';
import { 
  sendStatusChangeNotification, 
  PRIMARY_NOTIFICATION_EMAIL 
} from './services/emailService';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ComplaintTable } from './components/ComplaintTable';
import { ComplaintModal } from './components/ComplaintModal';
import { EmailLogModal } from './components/EmailLogModal';
import { PrintReportModal } from './components/PrintReportModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { DataBackupModal } from './components/DataBackupModal';
import { formatThaiDate } from './utils/dateUtils';
import { CheckCircle2, Mail, Info, AlertTriangle } from 'lucide-react';

export default function App() {
  const [complaints, setComplaints] = useState<Complaint[]>(() => getStoredComplaints());
  const [currentUser, setCurrentUserState] = useState<SystemUser>(() => getCurrentUser());
  const [activeFilter, setActiveFilter] = useState<string>('all');
  
  // Modals state
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [isEmailLogModalOpen, setIsEmailLogModalOpen] = useState(false);
  const [isPrintReportModalOpen, setIsPrintReportModalOpen] = useState(false);
  const [isDataBackupModalOpen, setIsDataBackupModalOpen] = useState(false);
  const serverHydratedRef = useRef(false);

  // Toast notification state
  const [toast, setToast] = useState<{
    id: string;
    message: string;
    subtitle?: string;
    type?: 'success' | 'info' | 'warning';
  } | null>(null);

  // Hydrate from server persistent database on initial load (never creates mock data)
  useEffect(() => {
    let active = true;
    (async () => {
      const serverData = await fetchServerComplaints();
      if (!active) return;

      if (serverData) {
        if (serverData.exists) {
          setComplaints(serverData.complaints);
          saveComplaints(serverData.complaints);
        } else {
          const localExisting = getStoredComplaints();
          if (localExisting.length > 0) {
            await saveServerComplaints(localExisting);
          }
        }
      }
      serverHydratedRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  // Sync complaints to localStorage and server database on change
  useEffect(() => {
    saveComplaints(complaints);
    if (serverHydratedRef.current) {
      void saveServerComplaints(complaints);
    }
  }, [complaints]);

  // Handle User Change
  const handleUserChange = (user: SystemUser) => {
    setCurrentUserState(user);
    setCurrentUser(user);
    showToast(`เปลี่ยนผู้ใช้งานเป็น "${user.name}" (${user.role})`, 'info');
  };

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'success', subtitle?: string) => {
    setToast({
      id: String(Date.now()),
      message,
      subtitle,
      type
    });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Open modal to create new complaint
  const handleOpenNewComplaint = () => {
    setSelectedComplaint(null);
    setIsComplaintModalOpen(true);
  };

  // Open modal to view/edit complaint
  const handleSelectComplaint = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setIsComplaintModalOpen(true);
  };

  // Save or update complaint
  const handleSaveComplaint = async (
    updatedComplaint: Complaint,
    auditAction: string,
    triggerEmail: boolean
  ) => {
    const now = new Date().toISOString();
    
    // Create audit log entry
    const newAuditEntry = {
      id: 'audit-' + Date.now(),
      timestamp: now,
      userName: currentUser.name,
      userRole: currentUser.role,
      userEmail: currentUser.email,
      action: auditAction,
      details: `บันทึกโดย ${currentUser.name} (${currentUser.position})`
    };

    let updatedAuditLogs = [newAuditEntry, ...(updatedComplaint.auditLogs || [])];
    let updatedEmailLogs = [...(updatedComplaint.emailLogs || [])];

    // Check if email dispatch needed
    if (triggerEmail) {
      const emailLog = await sendStatusChangeNotification(
        updatedComplaint,
        auditAction,
        currentUser
      );
      updatedEmailLogs = [emailLog, ...updatedEmailLogs];

      showToast(
        `บันทึกข้อมูลเรียบร้อยแล้ว`,
        'success',
        `ระบบส่งอีเมลแจ้งเตือนไปยัง ${PRIMARY_NOTIFICATION_EMAIL} แล้ว`
      );
    } else {
      showToast('บันทึกข้อมูลเรียบร้อยแล้ว', 'success');
    }

    const finalizedComplaint: Complaint = {
      ...updatedComplaint,
      auditLogs: updatedAuditLogs,
      emailLogs: updatedEmailLogs,
      updatedAt: now,
    };

    setComplaints((prev) => {
      const exists = prev.some((c) => c.id === finalizedComplaint.id);
      if (exists) {
        return prev.map((c) => (c.id === finalizedComplaint.id ? finalizedComplaint : c));
      }
      return [finalizedComplaint, ...prev];
    });
  };

  // Quick inline status change from table dropdown
  const handleQuickStatusChange = async (
    complaintId: string,
    newStatus: ComplaintStatus,
    remarkNote: string,
    completionNo?: string,
    completionDate?: string
  ) => {
    const target = complaints.find((c) => c.id === complaintId);
    if (!target) return;

    const getStatusLabel = (s: ComplaintStatus) => {
      switch (s) {
        case 'completed': return 'เรื่องเสร็จ';
        case 'cancelled': return 'ยกเลิกคำร้อง';
        default: return 'กำลังดำเนินการ';
      }
    };

    const oldStatusLabel = getStatusLabel(target.status);
    const newStatusLabel = getStatusLabel(newStatus);

    const now = new Date().toISOString();
    const actionDesc = `เปลี่ยนสถานะจาก "${oldStatusLabel}" เป็น "${newStatusLabel}"`;

    const newAuditEntry = {
      id: 'audit-' + Date.now(),
      timestamp: now,
      userName: currentUser.name,
      userRole: currentUser.role,
      userEmail: currentUser.email,
      action: actionDesc,
      details: `${completionNo ? `เรื่องเสร็จที่: ${completionNo} • ` : ''}หมายเหตุ: ${remarkNote || 'ไม่มีหมายเหตุเพิ่มเติม'}`
    };

    const updated: Complaint = {
      ...target,
      status: newStatus,
      completionNo: completionNo !== undefined ? completionNo : target.completionNo,
      completionDate: completionDate || ((newStatus === 'completed' || newStatus === 'cancelled') ? now.split('T')[0] : target.completionDate),
      remarks: remarkNote ? `${target.remarks ? target.remarks + '\n' : ''}[${formatThaiDate(now)}] ${remarkNote}` : target.remarks,
      updatedAt: now,
    };

    // Dispatch notification to tossapol6868@gmail.com
    const emailLog = await sendStatusChangeNotification(
      updated,
      actionDesc,
      currentUser,
      oldStatusLabel
    );

    updated.auditLogs = [newAuditEntry, ...(target.auditLogs || [])];
    updated.emailLogs = [emailLog, ...(target.emailLogs || [])];

    setComplaints((prev) => prev.map((c) => (c.id === complaintId ? updated : c)));

    showToast(
      `เปลี่ยนสถานะเป็น "${newStatusLabel}" เรียบร้อยแล้ว`,
      'success',
      `ส่งอีเมลแจ้งเตือนถึง ${PRIMARY_NOTIFICATION_EMAIL} สำเร็จ`
    );
  };

  // Delete complaint
  const handleDeleteComplaint = (complaintId: string) => {
    const target = complaints.find((c) => c.id === complaintId);
    setComplaints((prev) => prev.filter((c) => c.id !== complaintId));
    if (selectedComplaint?.id === complaintId) {
      setIsComplaintModalOpen(false);
      setSelectedComplaint(null);
    }
    showToast(
      `ลบคำร้อง${target ? `เลขที่ ${target.complaintNo}` : ''} เรียบร้อยแล้ว`,
      'warning',
      target ? `${target.employeeName} (${target.employerName})` : undefined
    );
  };

  // Inline update completion info from table
  const handleUpdateCompletionInfo = (
    complaintId: string,
    completionNo: string,
    completionDate: string
  ) => {
    const now = new Date().toISOString();
    setComplaints((prev) =>
      prev.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              completionNo: completionNo || undefined,
              completionDate: completionDate || undefined,
              updatedAt: now,
            }
          : c
      )
    );
  };

  // Trigger on-demand email dispatch
  const handleTriggerEmailDispatch = async (complaint: Complaint, reason: string) => {
    const emailLog = await sendStatusChangeNotification(complaint, reason, currentUser);
    
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === complaint.id) {
          return {
            ...c,
            emailLogs: [emailLog, ...(c.emailLogs || [])]
          };
        }
        return c;
      })
    );

    showToast(
      `ส่งอีเมลแจ้งเตือนเรียบร้อยแล้ว`,
      'success',
      `ส่งถึง ${PRIMARY_NOTIFICATION_EMAIL}`
    );
  };

  // Collect all email logs across complaints
  const allEmailLogs = React.useMemo(() => {
    const logs: EmailDispatchLog[] = [];
    complaints.forEach((c) => {
      if (c.emailLogs) {
        logs.push(...c.emailLogs);
      }
    });
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [complaints]);

  // Export CSV with UTF-8 BOM
  const handleExportCsv = () => {
    const headers = [
      'เลขที่คำร้อง',
      'ชื่อ-นามสกุล ลูกจ้าง',
      'เลขประจำตัวประชาชน',
      'เบอร์โทรศัพท์ลูกจ้าง',
      'สถานประกอบการ/นายจ้าง',
      'ประเภทกิจการ',
      'ประเด็นข้อร้องเรียน',
      'จำนวนเงินเรียกร้อง (บาท)',
      'จำนวนเงินเยียวยาได้จริง (บาท)',
      'วันรับเรื่อง',
      'วันครบกำหนด 60 วัน',
      'ขอขยายเวลา 30 วัน (เป็น 90 วัน)',
      'วันครบกำหนด 90 วัน',
      'สถานะการดำเนินงาน',
      'ขั้นตอนระหว่างดำเนินการ',
      'วันที่ดำเนินการ',
      'คำสั่งพนักงานตรวจแรงงานที่',
      'ลงวันที่คำสั่งฯ',
      'ขออนุมัติดำเนินคดี',
      'เลขที่หนังสือดำเนินคดี',
      'หมายเหตุประกอบการพิจารณา',
      'ผู้รับผิดชอบ'
    ];

    const rows = complaints.map((c) => [
      `"${c.complaintNo.replace(/^คร\.?\s*/i, '')}"`,
      `"${c.employeeName}"`,
      `"${c.employeeIdCard || '-'}"`,
      `"${c.employeePhone || '-'}"`,
      `"${c.employerName}"`,
      `"${c.businessType || '-'}"`,
      `"${c.categoryTitle}"`,
      c.claimAmount,
      c.recoveredAmount || 0,
      `"${c.receivedDate}"`,
      `"${c.deadline60Date}"`,
      c.isExtended30Days ? 'ขยายเวลาเป็น 90 วัน (สถานะสีแดง)' : 'กรอบเวลาปกติ 60 วัน (สถานะสีน้ำเงิน)',
      `"${c.deadline90Date}"`,
      `"${c.status === 'completed' ? 'เรื่องเสร็จ' : c.status === 'cancelled' ? 'ยกเลิกคำร้อง' : 'กำลังดำเนินการ'}"`,
      `"${c.inProgressHistory && c.inProgressHistory.length > 0 ? c.inProgressHistory.map((s, idx) => `${idx + 1}. ${IN_PROGRESS_STAGE_LABELS[s.stage]}${s.date ? ` (${s.date})` : ''}`).join(' | ') : (c.inProgressStage ? IN_PROGRESS_STAGE_LABELS[c.inProgressStage] : '-')}"`,
      `"${c.inProgressDate || '-'}"`,
      `"${c.inspectorOrderNo || '-'}"`,
      `"${c.inspectorOrderDateText || '-'}"`,
      c.requestProsecution ? 'ขออนุมัติ' : 'ไม่มี',
      `"${c.prosecutionDocNo || '-'}"`,
      `"${(c.remarks || '').replace(/"/g, '""')}"`,
      `"${c.assignedOfficer}"`
    ]);

    // UTF-8 BOM for Thai Excel compatibility
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `รายงานคำร้องเรียนแรงงาน_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    showToast('ส่งออกข้อมูล CSV/Excel เรียบร้อยแล้ว', 'info');
  };

  // Import complaints from local JSON backup file
  const handleImportComplaints = (imported: Complaint[], mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setComplaints(imported);
      showToast('นำเข้าข้อมูลเรียบร้อยแล้ว', 'success', `โหลดข้อมูล ${imported.length} รายการแทนที่ข้อมูลเดิมแล้ว`);
      return;
    }

    setComplaints((prev) => {
      const existingIds = new Set(prev.map((c) => c.id));
      const newOnes = imported.filter((c) => !existingIds.has(c.id));
      return [...newOnes, ...prev];
    });
    showToast('รวมข้อมูลจากไฟล์เรียบร้อยแล้ว', 'success', `นำเข้าข้อมูลจากไฟล์ ${imported.length} รายการ`);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      
      {/* Top Application Header */}
      <Header
        currentUser={currentUser}
        onUserChange={handleUserChange}
        complaints={complaints}
        onNewComplaint={handleOpenNewComplaint}
        onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
        onOpenEmailLog={() => setIsEmailLogModalOpen(true)}
        onOpenPrintReport={() => setIsPrintReportModalOpen(true)}
        onOpenDataBackup={() => setIsDataBackupModalOpen(true)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 w-full px-3 sm:px-5 lg:px-6 py-4 space-y-4">
        
        {/* Monthly Dashboard View */}
        <DashboardView
          complaints={complaints}
          onSelectComplaint={handleSelectComplaint}
          onFilterChange={(filter) => setActiveFilter(filter)}
        />

        {/* Complaints Data Table */}
        <ComplaintTable
          complaints={complaints}
          currentUser={currentUser}
          onSelectComplaint={handleSelectComplaint}
          onQuickStatusChange={handleQuickStatusChange}
          onDeleteComplaint={handleDeleteComplaint}
          onUpdateCompletionInfo={handleUpdateCompletionInfo}
          onExportCsv={handleExportCsv}
          onNewComplaint={handleOpenNewComplaint}
          onOpenDataBackup={() => setIsDataBackupModalOpen(true)}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />

      </main>

      {/* Floating System Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-800 flex items-start gap-3 max-w-md">
            <div className="mt-0.5">
              {toast.type === 'success' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              ) : toast.type === 'warning' ? (
                <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="text-xs font-bold text-white">{toast.message}</div>
              {toast.subtitle && (
                <div className="text-[11px] text-slate-400 mt-0.5">{toast.subtitle}</div>
              )}
            </div>

            <button
              onClick={() => setToast(null)}
              className="text-slate-500 hover:text-white text-xs ml-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Complaint Detail / Edit / Create Modal */}
      <ComplaintModal
        isOpen={isComplaintModalOpen}
        onClose={() => setIsComplaintModalOpen(false)}
        complaint={selectedComplaint}
        currentUser={currentUser}
        onSave={handleSaveComplaint}
        onDelete={handleDeleteComplaint}
        onTriggerEmailDispatch={handleTriggerEmailDispatch}
      />

      {/* Email Outbox Log Modal */}
      <EmailLogModal
        isOpen={isEmailLogModalOpen}
        onClose={() => setIsEmailLogModalOpen(false)}
        emailLogs={allEmailLogs}
        onSendTestEmail={() => {
          if (complaints.length > 0) {
            handleTriggerEmailDispatch(complaints[0], 'ทดสอบการส่งอีเมลระบบแจ้งเตือน');
          }
        }}
      />

      {/* Printable Monthly Official Report Modal */}
      <PrintReportModal
        isOpen={isPrintReportModalOpen}
        onClose={() => setIsPrintReportModalOpen(false)}
        complaints={complaints}
      />

      {/* Notification Drawer */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        complaints={complaints}
        onSelectComplaint={handleSelectComplaint}
      />

      {/* Local File Save / Backup Modal */}
      <DataBackupModal
        isOpen={isDataBackupModalOpen}
        onClose={() => setIsDataBackupModalOpen(false)}
        complaints={complaints}
        onImportComplaints={handleImportComplaints}
        onExportCsv={handleExportCsv}
        onShowToast={showToast}
      />

    </div>
  );
}
