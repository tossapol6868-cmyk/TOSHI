import React, { useState, useEffect } from 'react';
import { 
  Complaint, 
  ComplaintCategory, 
  ComplaintStatus, 
  InProgressStage,
  InProgressLogItem,
  IN_PROGRESS_STAGE_LABELS,
  ProsecutionStatus, 
  SystemUser, 
  FileAttachment,
  ClaimItem,
  EmployeeItem
} from '../types/complaint';
import { DeadlineBadge } from './DeadlineBadge';
import { addDays, formatThaiDate, formatThaiDateTime, getComplaintDeadlineInfo, formatBaht } from '../utils/dateUtils';
import { PRIMARY_NOTIFICATION_EMAIL } from '../services/emailService';
import { parseDbdCopiedText, DbdEntityResult } from '../utils/dbdParser';
import { 
  X, 
  Save, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Gavel, 
  FileText, 
  Paperclip, 
  History, 
  Mail, 
  Upload, 
  Trash2, 
  Download, 
  ExternalLink,
  ShieldAlert,
  Send,
  Calendar,
  User,
  Users,
  Plus,
  Edit2,
  Check,
  Search,
  Building2,
  Loader2,
  ClipboardPaste,
  Copy
} from 'lucide-react';

interface ComplaintModalProps {
  isOpen: boolean;
  onClose: () => void;
  complaint?: Complaint | null; // null for creating new
  currentUser: SystemUser;
  onSave: (savedComplaint: Complaint, auditAction: string, triggerEmail: boolean) => void;
  onDelete?: (complaintId: string) => void;
  onTriggerEmailDispatch: (complaint: Complaint, reason: string) => void;
}

export const ComplaintModal: React.FC<ComplaintModalProps> = ({
  isOpen,
  onClose,
  complaint,
  currentUser,
  onSave,
  onDelete,
  onTriggerEmailDispatch,
}) => {
  const isEditing = Boolean(complaint);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'timeline' | 'status' | 'prosecution' | 'files' | 'audit' | 'email'>('info');

  // Form State
  const [complaintNo, setComplaintNo] = useState('');
  
  // Multi-Employee State
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [currentEmpName, setCurrentEmpName] = useState('');
  const [currentEmpIdCard, setCurrentEmpIdCard] = useState('');
  const [currentEmpPhone, setCurrentEmpPhone] = useState('');
  const [currentEmpPosition, setCurrentEmpPosition] = useState('');
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [empInputError, setEmpInputError] = useState('');
  
  const [employerName, setEmployerName] = useState('');
  const [employerJuristicId, setEmployerJuristicId] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [employerAddress, setEmployerAddress] = useState('');
  const [employerPhone, setEmployerPhone] = useState('');

  // DBD DataWarehouse Search & Smart Paste State
  const [dbdQuery, setDbdQuery] = useState('');
  const [dbdSearching, setDbdSearching] = useState(false);
  const [dbdResults, setDbdResults] = useState<DbdEntityResult[]>([]);
  const [dbdSources, setDbdSources] = useState<{ uri: string; title: string }[]>([]);
  const [dbdError, setDbdError] = useState('');
  const [dbdAppliedNotice, setDbdAppliedNotice] = useState('');
  const [showDbdPasteBox, setShowDbdPasteBox] = useState(false);
  const [dbdRawText, setDbdRawText] = useState('');
  const [dbdParsing, setDbdParsing] = useState(false);
  const [copiedQuery, setCopiedQuery] = useState(false);
  
  // Current Employee's Claim Items State (attached to the employee being added/edited)
  const [currentEmpClaims, setCurrentEmpClaims] = useState<ClaimItem[]>([]);
  const [currentClaimCategory, setCurrentClaimCategory] = useState<ComplaintCategory>('wage');
  const [currentClaimTitle, setCurrentClaimTitle] = useState('ค่าจ้าง');
  const [currentClaimAmount, setCurrentClaimAmount] = useState('');
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [claimInputError, setClaimInputError] = useState('');
  const [formSubmitError, setFormSubmitError] = useState('');
  const [recoveredAmount, setRecoveredAmount] = useState<number>(0);
  const [details, setDetails] = useState('');
  
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isExtended30Days, setIsExtended30Days] = useState(false);
  const [extensionReason, setExtensionReason] = useState('');
  
  const [status, setStatus] = useState<ComplaintStatus>('in_progress');
  const [inProgressStage, setInProgressStage] = useState<InProgressStage | ''>('');
  const [inProgressDate, setInProgressDate] = useState('');
  const [inProgressHistory, setInProgressHistory] = useState<InProgressLogItem[]>([]);
  const [editingInProgressId, setEditingInProgressId] = useState<string | null>(null);
  const [inProgressError, setInProgressError] = useState('');
  const [inspectorOrderNo, setInspectorOrderNo] = useState('');
  const [inspectorOrderDateText, setInspectorOrderDateText] = useState('');
  const [completionNo, setCompletionNo] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [legalProvisions, setLegalProvisions] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  
  const [requestProsecution, setRequestProsecution] = useState(false);
  const [prosecutionStatus, setProsecutionStatus] = useState<ProsecutionStatus>('none');
  const [prosecutionDocNo, setProsecutionDocNo] = useState('');
  const [prosecutionNotes, setProsecutionNotes] = useState('');
  
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [selectedAttachmentCategory, setSelectedAttachmentCategory] = useState<FileAttachment['category']>('complaint_form');

  // Initialize or populate state when modal opens
  useEffect(() => {
    if (complaint) {
      setComplaintNo(complaint.complaintNo);
      
      // Populate employees list with per-employee claims (backward compatible with legacy complaints)
      const fallbackClaims: ClaimItem[] =
        complaint.claimItems && complaint.claimItems.length > 0
          ? complaint.claimItems
          : [
              {
                id: 'item-1',
                category: complaint.category,
                title: complaint.categoryTitle || complaint.category,
                amount: complaint.claimAmount || 0,
              },
            ];

      if (complaint.employees && complaint.employees.length > 0) {
        const hasPerEmployeeClaims = complaint.employees.some(
          (emp) => emp.claimItems && emp.claimItems.length > 0
        );
        if (hasPerEmployeeClaims) {
          setEmployees(
            complaint.employees.map((emp) => ({
              ...emp,
              claimItems: emp.claimItems ? [...emp.claimItems] : [],
            }))
          );
        } else {
          setEmployees(
            complaint.employees.map((emp, idx) => ({
              ...emp,
              claimItems: idx === 0 ? fallbackClaims : [],
            }))
          );
        }
      } else if (complaint.employeeName) {
        setEmployees([
          {
            id: 'emp-' + Date.now(),
            name: complaint.employeeName,
            idCard: complaint.employeeIdCard || '',
            phone: complaint.employeePhone || '',
            position: complaint.employeePosition || '',
            claimItems: fallbackClaims,
          },
        ]);
      } else {
        setEmployees([]);
      }
      setCurrentEmpName('');
      setCurrentEmpIdCard('');
      setCurrentEmpPhone('');
      setCurrentEmpPosition('');
      setEditingEmpId(null);
      setEmpInputError('');

      setEmployerName(complaint.employerName);
      setEmployerJuristicId(complaint.employerJuristicId || '');
      setBusinessType(complaint.businessType || '');
      setEmployerAddress(complaint.employerAddress || '');
      setEmployerPhone(complaint.employerPhone || '');
      setDbdQuery(complaint.employerJuristicId || complaint.employerName || '');
      setDbdResults([]);
      setDbdSources([]);
      setDbdError('');
      setDbdAppliedNotice('');
      setShowDbdPasteBox(false);
      setDbdRawText('');

      setCurrentEmpClaims([]);
      setCurrentClaimCategory('wage');
      setCurrentClaimTitle('ค่าจ้าง');
      setCurrentClaimAmount('');
      setEditingClaimId(null);
      setClaimInputError('');
      setFormSubmitError('');
      setRecoveredAmount(complaint.recoveredAmount || 0);
      setDetails(complaint.details);
      setReceivedDate(complaint.receivedDate);
      setIsExtended30Days(complaint.isExtended30Days);
      setExtensionReason(complaint.extensionReason || '');
      setStatus(complaint.status);
      if (complaint.inProgressHistory && complaint.inProgressHistory.length > 0) {
        setInProgressHistory([...complaint.inProgressHistory]);
      } else if (complaint.inProgressStage) {
        setInProgressHistory([
          {
            id: 'ip-legacy-1',
            stage: complaint.inProgressStage,
            date: complaint.inProgressDate || '',
          },
        ]);
      } else {
        setInProgressHistory([]);
      }
      setInProgressStage('');
      setInProgressDate('');
      setEditingInProgressId(null);
      setInProgressError('');
      setInspectorOrderNo(complaint.inspectorOrderNo || '');
      setInspectorOrderDateText(complaint.inspectorOrderDateText || '');
      setCompletionNo(complaint.completionNo || '');
      setCompletionDate(complaint.completionDate || '');
      setRemarks(complaint.remarks || '');
      setLegalProvisions(complaint.legalProvisions || '');
      setResolutionSummary(complaint.resolutionSummary || '');
      setRequestProsecution(complaint.requestProsecution);
      setProsecutionStatus(complaint.prosecutionStatus);
      setProsecutionDocNo(complaint.prosecutionDocNo || '');
      setProsecutionNotes(complaint.prosecutionNotes || '');
      setAttachments(complaint.attachments || []);
    } else {
      // New complaint default
      const yearBE = new Date().getFullYear() + 543;
      const randomNum = Math.floor(Math.random() * 89) + 10;
      setComplaintNo(`${randomNum}/${yearBE}`);
      setEmployees([]);
      setCurrentEmpName('');
      setCurrentEmpIdCard('');
      setCurrentEmpPhone('');
      setCurrentEmpPosition('');
      setEditingEmpId(null);
      setEmpInputError('');

      setEmployerName('');
      setEmployerJuristicId('');
      setBusinessType('');
      setEmployerAddress('');
      setEmployerPhone('');
      setDbdQuery('');
      setDbdResults([]);
      setDbdSources([]);
      setDbdError('');
      setDbdAppliedNotice('');
      setShowDbdPasteBox(false);
      setDbdRawText('');
      setCurrentEmpClaims([]);
      setCurrentClaimCategory('wage');
      setCurrentClaimTitle('ค่าจ้าง');
      setCurrentClaimAmount('');
      setEditingClaimId(null);
      setClaimInputError('');
      setFormSubmitError('');
      setRecoveredAmount(0);
      setDetails('');
      setReceivedDate(new Date().toISOString().split('T')[0]);
      setIsExtended30Days(false);
      setExtensionReason('');
      setStatus('in_progress');
      setInProgressHistory([]);
      setInProgressStage('');
      setInProgressDate('');
      setEditingInProgressId(null);
      setInProgressError('');
      setInspectorOrderNo('');
      setInspectorOrderDateText('');
      setCompletionNo('');
      setCompletionDate('');
      setRemarks('');
      setLegalProvisions('พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541');
      setResolutionSummary('');
      setRequestProsecution(false);
      setProsecutionStatus('none');
      setProsecutionDocNo('');
      setProsecutionNotes('');
      setAttachments([]);
    }
    setActiveTab('info');
  }, [complaint, isOpen]);

  if (!isOpen) return null;

  // Auto-calculated dates
  const deadline60Date = addDays(receivedDate, 60);
  const deadline90Date = addDays(receivedDate, 90);

  // Category Title map
  const categoryTitles: Record<ComplaintCategory, string> = {
    wage: 'ค่าจ้าง',
    piece_rate_wage: 'ค่าจ้างตามผลงาน',
    overtime: 'ค่าล่วงเวลา',
    holiday_work: 'ค่าทำงานในวันหยุด',
    holiday_overtime: 'ค่าล่วงเวลาในวันหยุด',
    severance_pay: 'ค่าชดเชยการเลิกจ้าง',
    advance_notice: 'ค่าจ้างแทนการบอกกล่าวล่วงหน้า',
    work_guarantee: 'เงินประกันการทำงาน',
    minimum_wage: 'ค่าจ้างขั้นต่ำ',
    interest_surcharge: 'ดอกเบี้ยและเงินเพิ่ม',
    other: 'เงินอื่น ๆ'
  };

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const newAttachment: FileAttachment = {
          id: 'file-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          uploadedAt: new Date().toISOString(),
          category: selectedAttachmentCategory,
          dataUrl
        };
        setAttachments((prev) => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    });
    // Reset file input value
    e.target.value = '';
  };

  // Remove attachment
  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Per-Employee Claim Item Management Handlers
  const handleSelectClaimCategory = (newCat: ComplaintCategory) => {
    setCurrentClaimCategory(newCat);
    setCurrentClaimTitle(newCat === 'other' ? '' : categoryTitles[newCat]);
    if (claimInputError) setClaimInputError('');
  };

  const commitDraftClaimIntoList = (baseList: ClaimItem[], allowEmptyTitleFallback = false): { items: ClaimItem[]; error?: string } => {
    const rawAmount = currentClaimAmount.trim();
    if (!rawAmount) {
      return { items: [...baseList] };
    }

    const parsedAmount = parseFloat(rawAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
      return {
        items: baseList,
        error: 'กรุณากรอกจำนวนเงินเรียกร้องให้ถูกต้อง (ตั้งแต่ 0 บาทขึ้นไป)',
      };
    }

    const resolvedTitle =
      currentClaimTitle.trim() ||
      (currentClaimCategory === 'other'
        ? allowEmptyTitleFallback
          ? 'เงินอื่น ๆ'
          : ''
        : categoryTitles[currentClaimCategory]);

    if (!resolvedTitle) {
      return {
        items: baseList,
        error: 'กรุณากรอกรายละเอียดหัวข้อสำหรับหมวดหมู่ "เงินอื่น ๆ"',
      };
    }

    if (editingClaimId) {
      return {
        items: baseList.map((item) =>
          item.id === editingClaimId
            ? {
                ...item,
                category: currentClaimCategory,
                title: resolvedTitle,
                amount: parsedAmount,
              }
            : item
        ),
      };
    }

    return {
      items: [
        ...baseList,
        {
          id: 'item-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          category: currentClaimCategory,
          title: resolvedTitle,
          amount: parsedAmount,
        },
      ],
    };
  };

  const handleSaveClaimItem = () => {
    const resolvedTitle =
      currentClaimTitle.trim() ||
      (currentClaimCategory === 'other' ? '' : categoryTitles[currentClaimCategory]);

    if (!resolvedTitle) {
      setClaimInputError('กรุณากรอกรายละเอียดหัวข้อสำหรับหมวดหมู่ "เงินอื่น ๆ"');
      return;
    }

    const rawAmount = currentClaimAmount.trim();
    const parsedAmount = parseFloat(rawAmount);
    if (!rawAmount || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      setClaimInputError('กรุณากรอกจำนวนเงินเรียกร้องให้ถูกต้อง (ตั้งแต่ 0 บาทขึ้นไป)');
      return;
    }

    setClaimInputError('');
    setFormSubmitError('');

    if (editingClaimId) {
      setCurrentEmpClaims((prev) =>
        prev.map((item) =>
          item.id === editingClaimId
            ? {
                ...item,
                category: currentClaimCategory,
                title: resolvedTitle,
                amount: parsedAmount,
              }
            : item
        )
      );
      setEditingClaimId(null);
    } else {
      const newClaim: ClaimItem = {
        id: 'item-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        category: currentClaimCategory,
        title: resolvedTitle,
        amount: parsedAmount,
      };
      setCurrentEmpClaims((prev) => [...prev, newClaim]);
    }

    // Reset current claim inputs so user can add another claim category for this employee immediately
    setCurrentClaimCategory('wage');
    setCurrentClaimTitle(categoryTitles['wage']);
    setCurrentClaimAmount('');
  };

  const handleEditClaimItem = (item: ClaimItem) => {
    setEditingClaimId(item.id);
    setCurrentClaimCategory(item.category);
    setCurrentClaimTitle(item.title);
    setCurrentClaimAmount(String(item.amount));
    setClaimInputError('');
  };

  const handleCancelEditClaimItem = () => {
    setEditingClaimId(null);
    setCurrentClaimCategory('wage');
    setCurrentClaimTitle(categoryTitles['wage']);
    setCurrentClaimAmount('');
    setClaimInputError('');
  };

  const handleDeleteClaimItem = (itemId: string) => {
    setCurrentEmpClaims((prev) => prev.filter((item) => item.id !== itemId));
    if (editingClaimId === itemId) {
      handleCancelEditClaimItem();
    }
  };

  // Employee + Per-Employee Claims Management Handlers
  const resetEmployeeAndClaimInputs = () => {
    setEditingEmpId(null);
    setCurrentEmpName('');
    setCurrentEmpIdCard('');
    setCurrentEmpPhone('');
    setCurrentEmpPosition('');
    setEmpInputError('');
    setCurrentEmpClaims([]);
    setEditingClaimId(null);
    setCurrentClaimCategory('wage');
    setCurrentClaimTitle(categoryTitles['wage']);
    setCurrentClaimAmount('');
    setClaimInputError('');
  };

  const handleSaveEmployee = () => {
    const trimmedName = currentEmpName.trim();
    if (!trimmedName) {
      setEmpInputError('กรุณากรอกชื่อ-นามสกุลลูกจ้าง');
      return;
    }
    setEmpInputError('');

    const committed = commitDraftClaimIntoList(currentEmpClaims, false);
    if (committed.error) {
      setClaimInputError(committed.error);
      return;
    }

    if (committed.items.length === 0) {
      setClaimInputError('กรุณากรอกหมวดหมู่ข้อร้องเรียนและจำนวนเงินเรียกร้องสำหรับลูกจ้างคนนี้อย่างน้อย 1 รายการ');
      return;
    }

    setClaimInputError('');
    setFormSubmitError('');

    if (editingEmpId) {
      // Update existing employee & their claim items
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === editingEmpId
            ? {
                ...emp,
                name: trimmedName,
                idCard: currentEmpIdCard.trim() || undefined,
                phone: currentEmpPhone.trim() || undefined,
                position: currentEmpPosition.trim() || undefined,
                claimItems: committed.items,
              }
            : emp
        )
      );
    } else {
      // Add new employee & their claim items
      const newEmp: EmployeeItem = {
        id: 'emp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        name: trimmedName,
        idCard: currentEmpIdCard.trim() || undefined,
        phone: currentEmpPhone.trim() || undefined,
        position: currentEmpPosition.trim() || undefined,
        claimItems: committed.items,
      };
      setEmployees((prev) => [...prev, newEmp]);
    }

    resetEmployeeAndClaimInputs();
  };

  const handleEditEmployee = (emp: EmployeeItem) => {
    setEditingEmpId(emp.id);
    setCurrentEmpName(emp.name);
    setCurrentEmpIdCard(emp.idCard || '');
    setCurrentEmpPhone(emp.phone || '');
    setCurrentEmpPosition(emp.position || '');
    setEmpInputError('');
    setCurrentEmpClaims(emp.claimItems ? [...emp.claimItems] : []);
    setEditingClaimId(null);
    setCurrentClaimCategory('wage');
    setCurrentClaimTitle(categoryTitles['wage']);
    setCurrentClaimAmount('');
    setClaimInputError('');
  };

  const handleCancelEditEmployee = () => {
    resetEmployeeAndClaimInputs();
  };

  const handleDeleteEmployee = (empId: string) => {
    setEmployees((prev) => prev.filter((emp) => emp.id !== empId));
    if (editingEmpId === empId) {
      resetEmployeeAndClaimInputs();
    }
  };

  // DBD DataWarehouse Search & Auto-Fill Handlers
  const applyDbdEntityToEmployer = (entity: DbdEntityResult) => {
    if (entity.companyName) setEmployerName(entity.companyName);
    if (entity.juristicId) setEmployerJuristicId(entity.juristicId);
    if (entity.businessType) setBusinessType(entity.businessType);
    if (entity.address) setEmployerAddress(entity.address);
    if (entity.phone) setEmployerPhone(entity.phone);
    setDbdAppliedNotice(
      `นำเข้าข้อมูล "${entity.companyName || entity.juristicId}" เรียบร้อยแล้ว ท่านสามารถตรวจสอบหรือแก้ไขเพิ่มเติมในช่องด้านล่างได้`
    );
    setDbdError('');
  };

  const handleDbdSearch = async () => {
    const q = dbdQuery.trim() || employerName.trim() || employerJuristicId.trim();
    if (!q || q.length < 2) {
      setDbdError('กรุณากรอกชื่อสถานประกอบการ / บริษัท หรือเลขทะเบียนนิติบุคคล 13 หลักเพื่อค้นหา');
      return;
    }
    setDbdQuery(q);
    setDbdSearching(true);
    setDbdError('');
    setDbdAppliedNotice('');
    setDbdResults([]);
    setDbdSources([]);

    try {
      const response = await fetch('/api/dbd/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await response.json();
      if (!response.ok) {
        setDbdError(data.error || 'ไม่สามารถค้นหาข้อมูลจากระบบได้ กรุณาเปิดค้นหาที่ datawarehouse.dbd.go.th โดยตรง');
        setShowDbdPasteBox(true);
        return;
      }

      const list: DbdEntityResult[] = Array.isArray(data.results) ? data.results : [];
      setDbdResults(list);
      setDbdSources(Array.isArray(data.sources) ? data.sources : []);
      if (list.length === 0) {
        setDbdError('ไม่พบข้อมูลนิติบุคคลที่ตรงกับคำค้น แนะนำให้คลิกปุ่ม "เปิดเว็บ datawarehouse.dbd.go.th" เพื่อค้นหาโดยตรง แล้วคัดลอกข้อมูลมาวางเพื่อกรอกอัตโนมัติ');
        setShowDbdPasteBox(true);
      }
    } catch {
      setDbdError('เกิดข้อผิดพลาดในการเชื่อมต่อระบบค้นหา กรุณาเปิดเว็บ datawarehouse.dbd.go.th โดยตรงแล้ววางข้อมูลลงในระบบ');
      setShowDbdPasteBox(true);
    } finally {
      setDbdSearching(false);
    }
  };

  const handleParseDbdText = async () => {
    const raw = dbdRawText.trim();
    if (!raw) {
      setDbdError('กรุณาวางข้อความที่คัดลอกจากหน้าเว็บ datawarehouse.dbd.go.th ก่อนกดดึงข้อมูล');
      return;
    }

    setDbdParsing(true);
    setDbdError('');

    // Fast client-side deterministic extraction first
    const localParsed = parseDbdCopiedText(raw);
    if (localParsed && localParsed.companyName && (localParsed.address || localParsed.businessType || localParsed.juristicId)) {
      applyDbdEntityToEmployer(localParsed);
      setShowDbdPasteBox(false);
      setDbdParsing(false);
      return;
    }

    try {
      const response = await fetch('/api/dbd/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: raw }),
      });
      const data = await response.json();
      if (!response.ok || !data.result) {
        if (localParsed) {
          applyDbdEntityToEmployer(localParsed);
          setShowDbdPasteBox(false);
        } else {
          setDbdError(data.error || 'ไม่พบข้อมูลนิติบุคคลในข้อความที่วาง กรุณาคัดลอกรายละเอียดบริษัทจากหน้าเว็บ DBD ให้ครบถ้วน');
        }
        return;
      }
      applyDbdEntityToEmployer(data.result as DbdEntityResult);
      setShowDbdPasteBox(false);
    } catch {
      if (localParsed) {
        applyDbdEntityToEmployer(localParsed);
        setShowDbdPasteBox(false);
      } else {
        setDbdError('ไม่สามารถประมวลผลข้อความได้ กรุณาลองคัดลอกข้อมูลให้ครบถ้วนอีกครั้ง');
      }
    } finally {
      setDbdParsing(false);
    }
  };

  const handleCopySearchQuery = async () => {
    const textToCopy = dbdQuery.trim() || employerJuristicId.trim() || employerName.trim();
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedQuery(true);
      setTimeout(() => setCopiedQuery(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted context
    }
  };

  const handleSaveInProgressStep = () => {
    if (!inProgressStage) {
      setInProgressError('กรุณาเลือกขั้นตอนการดำเนินการก่อนกดบันทึก');
      return;
    }

    if (editingInProgressId) {
      setInProgressHistory((prev) =>
        prev.map((item) =>
          item.id === editingInProgressId
            ? { ...item, stage: inProgressStage, date: inProgressDate }
            : item
        )
      );
      setEditingInProgressId(null);
    } else {
      const newStep: InProgressLogItem = {
        id: 'ip-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        stage: inProgressStage,
        date: inProgressDate,
      };
      setInProgressHistory((prev) => [...prev, newStep]);
    }

    setInProgressStage('');
    setInProgressDate('');
    setInProgressError('');
  };

  const handleEditInProgressStep = (item: InProgressLogItem) => {
    setEditingInProgressId(item.id);
    setInProgressStage(item.stage);
    setInProgressDate(item.date);
    setInProgressError('');
  };

  const handleCancelEditInProgressStep = () => {
    setEditingInProgressId(null);
    setInProgressStage('');
    setInProgressDate('');
    setInProgressError('');
  };

  const handleDeleteInProgressStep = (id: string) => {
    setInProgressHistory((prev) => prev.filter((item) => item.id !== id));
    if (editingInProgressId === id) {
      handleCancelEditInProgressStep();
    }
  };

  // Save changes
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // Auto-commit active employee & their claims if user filled them without clicking "บันทึกเพิ่มลูกจ้างและข้อร้องเรียน"
    let currentEmployees = [...employees];
    if (currentEmpName.trim()) {
      const committedDraft = commitDraftClaimIntoList(currentEmpClaims, true);
      if (committedDraft.error) {
        setClaimInputError(committedDraft.error);
        setFormSubmitError(committedDraft.error);
        setActiveTab('info');
        return;
      }

      if (editingEmpId) {
        currentEmployees = currentEmployees.map((emp) =>
          emp.id === editingEmpId
            ? {
                ...emp,
                name: currentEmpName.trim(),
                idCard: currentEmpIdCard.trim() || undefined,
                phone: currentEmpPhone.trim() || undefined,
                position: currentEmpPosition.trim() || undefined,
                claimItems: committedDraft.items,
              }
            : emp
        );
      } else {
        currentEmployees.push({
          id: 'emp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          name: currentEmpName.trim(),
          idCard: currentEmpIdCard.trim() || undefined,
          phone: currentEmpPhone.trim() || undefined,
          position: currentEmpPosition.trim() || undefined,
          claimItems: committedDraft.items,
        });
      }
    }

    const flattenedClaimItems: ClaimItem[] = currentEmployees.flatMap((emp) =>
      (emp.claimItems || []).map((item) => ({
        ...item,
        employeeId: emp.id,
        employeeName: emp.name,
      }))
    );

    if (!complaintNo.trim() || !receivedDate || currentEmployees.length === 0 || !employerName.trim() || flattenedClaimItems.length === 0) {
      const missingFields: string[] = [];
      if (!complaintNo.trim()) missingFields.push('เลขที่คำร้อง');
      if (!receivedDate) missingFields.push('วันรับเรื่อง (จากปฏิทิน)');
      if (currentEmployees.length === 0) {
        missingFields.push('ข้อมูลลูกจ้างอย่างน้อย 1 คน');
        setEmpInputError('กรุณากรอกข้อมูลลูกจ้างและกด "บันทึกข้อมูลลูกจ้างและข้อร้องเรียน" อย่างน้อย 1 คน');
      }
      if (flattenedClaimItems.length === 0) {
        missingFields.push('หมวดหมู่ข้อร้องเรียนและจำนวนเงินเรียกร้องอย่างน้อย 1 รายการ');
        setClaimInputError('กรุณากรอกหมวดหมู่ข้อร้องเรียนและจำนวนเงินเรียกร้องอย่างน้อย 1 รายการ');
      }
      if (!employerName.trim()) missingFields.push('ชื่อสถานประกอบการ / นายจ้าง');
      setFormSubmitError(`กรุณากรอกข้อมูลให้ครบถ้วน: ${missingFields.join(' • ')}`);
      setActiveTab('info');
      return;
    }
    setFormSubmitError('');

    let currentInProgressHistory = [...inProgressHistory];
    if (inProgressStage) {
      if (editingInProgressId) {
        currentInProgressHistory = currentInProgressHistory.map((item) =>
          item.id === editingInProgressId
            ? { ...item, stage: inProgressStage, date: inProgressDate }
            : item
        );
      } else {
        currentInProgressHistory.push({
          id: 'ip-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          stage: inProgressStage,
          date: inProgressDate,
        });
      }
    }
    const latestInProgress = currentInProgressHistory[currentInProgressHistory.length - 1];

    const now = new Date().toISOString();
    let auditAction = isEditing ? 'บันทึกแก้ไขข้อมูลคำร้อง' : 'ลงทะเบียนรับคำร้องใหม่';
    let triggerEmail = false;

    if (isEditing && complaint) {
      if (complaint.status !== status) {
        const getLabel = (s: ComplaintStatus) => {
          switch (s) {
            case 'completed': return 'เรื่องเสร็จ';
            case 'cancelled': return 'ยกเลิกคำร้อง';
            default: return 'กำลังดำเนินการ';
          }
        };
        auditAction = `เปลี่ยนสถานะเป็น "${getLabel(status)}"`;
        triggerEmail = true;
      } else if (!complaint.isExtended30Days && isExtended30Days) {
        auditAction = 'อนุมัติขยายระยะเวลา 30 วัน รวมเป็น 90 วัน (สถานะสีแดง)';
        triggerEmail = true;
      } else if (!complaint.requestProsecution && requestProsecution) {
        auditAction = 'บันทึกขออนุมัติดำเนินคดีแก่นายจ้าง';
        triggerEmail = true;
      } else if (
        latestInProgress &&
        (complaint.inProgressStage !== latestInProgress.stage ||
          (complaint.inProgressHistory?.length || 0) !== currentInProgressHistory.length)
      ) {
        auditAction = `อัปเดตขั้นตอนระหว่างดำเนินการ: ${IN_PROGRESS_STAGE_LABELS[latestInProgress.stage]}`;
      } else if (inspectorOrderNo.trim() && complaint.inspectorOrderNo !== inspectorOrderNo.trim()) {
        auditAction = `บันทึกออกคำสั่งพนักงานตรวจแรงงานที่ ${inspectorOrderNo.trim()}`;
      }
    } else {
      triggerEmail = true; // New complaint also dispatches email to tossapol6868@gmail.com
    }

    const primaryCategory = flattenedClaimItems[0]?.category || 'wage';
    const uniqueTitles = Array.from(
      new Set(
        flattenedClaimItems
          .map((item) => item.title.trim() || categoryTitles[item.category])
          .filter(Boolean)
      )
    );
    const combinedTitle = uniqueTitles.join(', ');
    const totalClaimAmount = flattenedClaimItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const primaryEmployee = currentEmployees[0];
    const combinedEmployeeName = currentEmployees.length > 1
      ? `${primaryEmployee.name} และคณะ (${currentEmployees.length} คน)`
      : primaryEmployee.name;

    const updatedComplaint: Complaint = {
      id: complaint?.id || 'comp-' + Date.now(),
      complaintNo: complaintNo.replace(/^คร\.?\s*/i, '').trim(),
      employeeName: combinedEmployeeName,
      employeeIdCard: primaryEmployee.idCard,
      employeePhone: primaryEmployee.phone || '',
      employeePosition: primaryEmployee.position,
      employees: currentEmployees,
      employerName,
      employerJuristicId: employerJuristicId.trim() || undefined,
      businessType,
      employerAddress,
      employerPhone,
      category: primaryCategory,
      categoryTitle: combinedTitle || categoryTitles[primaryCategory],
      claimAmount: totalClaimAmount,
      claimItems: flattenedClaimItems,
      recoveredAmount: Number(recoveredAmount) || 0,
      details,
      receivedDate,
      deadline60Date,
      isExtended30Days,
      extensionRequestDate: isExtended30Days ? (complaint?.extensionRequestDate || now.split('T')[0]) : undefined,
      extensionReason: isExtended30Days ? extensionReason : undefined,
      deadline90Date,
      status,
      inProgressStage: latestInProgress?.stage,
      inProgressDate: latestInProgress?.date || undefined,
      inProgressHistory: currentInProgressHistory.length > 0 ? currentInProgressHistory : undefined,
      inspectorOrderNo: inspectorOrderNo.trim() || undefined,
      inspectorOrderDateText: inspectorOrderDateText.trim() || undefined,
      completionNo: completionNo.trim() || undefined,
      completionDate: (status === 'completed' || status === 'cancelled') ? (completionDate || complaint?.completionDate || now.split('T')[0]) : undefined,
      resolutionSummary,
      remarks,
      legalProvisions,
      requestProsecution,
      prosecutionStatus: requestProsecution ? (prosecutionStatus === 'none' ? 'proposed' : prosecutionStatus) : 'none',
      prosecutionDocNo,
      prosecutionNotes,
      assignedOfficer: complaint?.assignedOfficer || `${currentUser.name} (${currentUser.email})`,
      attachments,
      auditLogs: complaint?.auditLogs || [],
      emailLogs: complaint?.emailLogs || [],
      createdAt: complaint?.createdAt || now,
      updatedAt: now,
    };

    onSave(updatedComplaint, auditAction, triggerEmail);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[95vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-4 sm:px-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg">
                  {isEditing ? `สำนวนคำร้องเลขที่ ${complaintNo}` : 'ลงทะเบียนคำร้องเรียนใหม่'}
                </h3>
                {isEditing && complaint && (
                  <DeadlineBadge complaint={complaint} />
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEditing 
                  ? `ผู้บันทึก: ${currentUser.name} • อีเมลแจ้งเตือน: ${PRIMARY_NOTIFICATION_EMAIL}`
                  : 'กรอกข้อมูลคำร้องของลูกจ้าง พร้อมคำนวณกรอบเวลา 60 วัน (สีน้ำเงิน) / 90 วัน (สีแดง)'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 flex items-center overflow-x-auto gap-1 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeTab === 'info'
                ? 'border-blue-600 text-blue-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>ข้อมูลคำร้อง & คู่กรณี</span>
          </button>

          <button
            onClick={() => setActiveTab('timeline')}
            className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeTab === 'timeline'
                ? 'border-blue-600 text-blue-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>กรอบเวลา 60 / 90 วัน</span>
            {isExtended30Days ? (
              <span className="w-2 h-2 rounded-full bg-rose-600" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-blue-600" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('status')}
            className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeTab === 'status'
                ? 'border-blue-600 text-blue-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            <span>สถานะ & หมายเหตุ</span>
          </button>

          <button
            onClick={() => setActiveTab('prosecution')}
            className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeTab === 'prosecution'
                ? 'border-blue-600 text-blue-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Gavel className="w-4 h-4" />
            <span>ขออนุมัติดำเนินคดี</span>
            {requestProsecution && (
              <span className="w-2 h-2 rounded-full bg-purple-600" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('files')}
            className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              activeTab === 'files'
                ? 'border-blue-600 text-blue-700 bg-white font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Paperclip className="w-4 h-4" />
            <span>แนบไฟล์ ({attachments.length})</span>
          </button>

          {isEditing && (
            <>
              <button
                onClick={() => setActiveTab('audit')}
                className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  activeTab === 'audit'
                    ? 'border-blue-600 text-blue-700 bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-4 h-4" />
                <span>ประวัติการแก้ไข ({complaint?.auditLogs?.length || 0})</span>
              </button>

              <button
                onClick={() => setActiveTab('email')}
                className={`py-3 px-3 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  activeTab === 'email'
                    ? 'border-blue-600 text-blue-700 bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mail className="w-4 h-4" />
                <span>ประวัติอีเมล</span>
              </button>
            </>
          )}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          
          {/* TAB 1: General Info & Parties */}
          {activeTab === 'info' && (
            <div className="space-y-4 text-xs">
              {formSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{formSubmitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">
                    เลขที่คำร้อง <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={complaintNo}
                    onChange={(e) => {
                      setComplaintNo(e.target.value);
                      if (formSubmitError) setFormSubmitError('');
                    }}
                    placeholder="เช่น 15/2569"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900 font-semibold"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>วันรับเรื่อง (จากปฏิทิน)</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={receivedDate}
                    onChange={(e) => {
                      setReceivedDate(e.target.value);
                      if (formSubmitError) setFormSubmitError('');
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900 font-semibold"
                  />
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500 px-0.5">
                    <span>
                      รับเรื่อง: <strong className="text-slate-700">{receivedDate ? formatThaiDate(receivedDate) : '-'}</strong>
                    </span>
                    {receivedDate && (
                      <span className={isExtended30Days ? 'text-rose-700 font-semibold' : 'text-blue-700 font-semibold'}>
                        ครบ {isExtended30Days ? '90' : '60'} วัน: {formatThaiDate(isExtended30Days ? deadline90Date : deadline60Date)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block font-bold text-transparent mb-1 select-none hidden sm:block">
                    สรุปยอดเงิน
                  </label>
                  <div className="w-full p-2.5 bg-amber-50/80 border border-amber-200 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-amber-800 block">
                        ยอดเงินเรียกร้องรวมทั้งหมด ({employees.length} คน)
                      </span>
                      <span className="text-base font-bold text-amber-900 font-heading">
                        {formatBaht(
                          employees.reduce(
                            (sum, emp) =>
                              sum +
                              (emp.claimItems || []).reduce(
                                (s, it) => s + (Number(it.amount) || 0),
                                0
                              ),
                            0
                          )
                        )}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200/80 whitespace-nowrap">
                      รวม {employees.reduce((c, emp) => c + (emp.claimItems?.length || 0), 0)} รายการ
                    </span>
                  </div>
                </div>
              </div>

              {/* Employee Info + Per-Employee Complaint Categories & Amounts */}
              <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-200/80 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-blue-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>ข้อมูลลูกจ้าง (ผู้ยื่นคำร้อง) และข้อร้องเรียนเฉพาะบุคคล</span>
                    <span className="text-rose-500 font-bold">*</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                      จำนวนลูกจ้างที่บันทึกแล้ว: {employees.length} คน
                    </span>
                  </div>
                </div>

                {/* Unified Input Card: Step 1 Employee Info -> Step 2 Claim Categories & Amounts -> Step 3 Save */}
                <div className={`p-3.5 sm:p-4 rounded-xl border transition-all space-y-3.5 ${
                  editingEmpId 
                    ? 'bg-amber-50/90 border-amber-300 shadow-xs' 
                    : 'bg-white border-blue-200 shadow-2xs'
                }`}>
                  {/* Step 1: Employee Identity */}
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        {editingEmpId ? (
                          <>
                            <Edit2 className="w-3.5 h-3.5 text-amber-600" />
                            <span>แก้ไขข้อมูลลูกจ้างและรายการข้อร้องเรียน</span>
                          </>
                        ) : (
                          <>
                            <User className="w-3.5 h-3.5 text-blue-600" />
                            <span>1. ระบุข้อมูลลูกจ้าง (ผู้ยื่นคำร้อง)</span>
                          </>
                        )}
                      </span>
                      {editingEmpId && (
                        <button
                          type="button"
                          onClick={handleCancelEditEmployee}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline"
                        >
                          ยกเลิกการแก้ไข
                        </button>
                      )}
                    </div>

                    {empInputError && (
                      <div className="mb-2.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        {empInputError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          ชื่อ-นามสกุล ลูกจ้าง <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={currentEmpName}
                          onChange={(e) => {
                            setCurrentEmpName(e.target.value);
                            if (empInputError) setEmpInputError('');
                          }}
                          placeholder="เช่น นายสมศักดิ์ มั่นคง"
                          className="w-full p-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          เลขประจำตัวประชาชน (13 หลัก)
                        </label>
                        <input
                          type="text"
                          maxLength={17}
                          value={currentEmpIdCard}
                          onChange={(e) => setCurrentEmpIdCard(e.target.value)}
                          placeholder="x-xxxx-xxxxx-xx-x"
                          className="w-full p-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-800"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          เบอร์โทรศัพท์ลูกจ้าง
                        </label>
                        <input
                          type="tel"
                          value={currentEmpPhone}
                          onChange={(e) => setCurrentEmpPhone(e.target.value)}
                          placeholder="เช่น 081-234-5678"
                          className="w-full p-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-800"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          ตำแหน่งงาน / แผนก
                        </label>
                        <input
                          type="text"
                          value={currentEmpPosition}
                          onChange={(e) => setCurrentEmpPosition(e.target.value)}
                          placeholder="เช่น ฝ่ายผลิต, ผู้จัดการ"
                          className="w-full p-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Claim Categories & Amounts for THIS Employee */}
                  <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/90 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-amber-600" />
                        <span>2. หมวดหมู่ข้อร้องเรียนและจำนวนเงินเรียกร้อง</span>
                        <span className="text-rose-500">*</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[10px] font-bold text-amber-900">
                          สำหรับ: {currentEmpName.trim() || 'ลูกจ้างที่กำลังกรอก'}
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-amber-800">
                        รวมของคนนี้ ({currentEmpClaims.length} เรื่อง):{' '}
                        {formatBaht(currentEmpClaims.reduce((s, it) => s + (Number(it.amount) || 0), 0))}
                      </span>
                    </div>

                    {claimInputError && (
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        {claimInputError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          หมวดหมู่ข้อร้องเรียน <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={currentClaimCategory}
                          onChange={(e) => handleSelectClaimCategory(e.target.value as ComplaintCategory)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 font-semibold"
                        >
                          <option value="wage">ค่าจ้าง</option>
                          <option value="piece_rate_wage">ค่าจ้างตามผลงาน</option>
                          <option value="overtime">ค่าล่วงเวลา</option>
                          <option value="holiday_work">ค่าทำงานในวันหยุด</option>
                          <option value="holiday_overtime">ค่าล่วงเวลาในวันหยุด</option>
                          <option value="severance_pay">ค่าชดเชยการเลิกจ้าง</option>
                          <option value="advance_notice">ค่าจ้างแทนการบอกกล่าวล่วงหน้า</option>
                          <option value="work_guarantee">เงินประกันการทำงาน</option>
                          <option value="minimum_wage">ค่าจ้างขั้นต่ำ</option>
                          <option value="interest_surcharge">ดอกเบี้ยและเงินเพิ่ม</option>
                          <option value="other">เงินอื่น ๆ</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          รายละเอียดหัวข้อ <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={currentClaimTitle}
                          onChange={(e) => {
                            setCurrentClaimTitle(e.target.value);
                            if (claimInputError) setClaimInputError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveClaimItem();
                            }
                          }}
                          placeholder="เช่น ค่าจ้างเดือน ม.ค. 69"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-800"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          จำนวนเงินเรียกร้อง (บาท) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={currentClaimAmount}
                          onChange={(e) => {
                            setCurrentClaimAmount(e.target.value);
                            if (claimInputError) setClaimInputError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveClaimItem();
                            }
                          }}
                          placeholder="เช่น 25000"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-xs text-slate-900 font-bold"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center gap-1">
                        {editingClaimId ? (
                          <>
                            <button
                              type="button"
                              onClick={handleSaveClaimItem}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                              title="บันทึกการแก้ไขข้อร้องเรียนนี้"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>บันทึก</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditClaimItem}
                              className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 transition-colors"
                              title="ยกเลิก"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSaveClaimItem}
                            className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-colors whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>เพิ่มข้อร้องเรียน</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mini Table of Claim Items Added for This Employee */}
                    {currentEmpClaims.length > 0 && (
                      <div className="bg-white rounded-lg border border-amber-200/80 overflow-hidden">
                        <table className="w-full text-left text-[11px]">
                          <thead>
                            <tr className="bg-amber-50/70 border-b border-amber-200/80 text-slate-600 font-semibold text-[10px]">
                              <th className="py-1.5 px-2 w-10 text-center">ที่</th>
                              <th className="py-1.5 px-2">หมวดหมู่</th>
                              <th className="py-1.5 px-2">รายละเอียดหัวข้อ</th>
                              <th className="py-1.5 px-2 text-right">จำนวนเงิน (บาท)</th>
                              <th className="py-1.5 px-2 text-right w-16">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {currentEmpClaims.map((item, idx) => (
                              <tr
                                key={item.id}
                                className={editingClaimId === item.id ? 'bg-amber-50/80' : 'hover:bg-slate-50'}
                              >
                                <td className="py-1.5 px-2 text-center font-bold text-slate-400">{idx + 1}</td>
                                <td className="py-1.5 px-2 font-semibold text-amber-900">
                                  {categoryTitles[item.category]}
                                </td>
                                <td className="py-1.5 px-2 text-slate-700">
                                  {item.title || categoryTitles[item.category]}
                                </td>
                                <td className="py-1.5 px-2 text-right font-bold font-mono text-slate-900">
                                  {formatBaht(Number(item.amount) || 0)}
                                </td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleEditClaimItem(item)}
                                      className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                      title="แก้ไขรายการนี้"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteClaimItem(item.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                                      title="ลบรายการนี้"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Step 3: Save Employee + Claims Button Row */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500">
                      ระบุข้อมูลลูกจ้างและจำนวนเงินเรียกร้องเสร็จแล้ว กดบันทึกข้อมูลเพื่อเก็บเป็นรายบุคคล (เพิ่มลูกจ้างคนถัดไปได้เรื่อย ๆ)
                    </p>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                      {editingEmpId ? (
                        <>
                          <button
                            type="button"
                            onClick={handleCancelEditEmployee}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
                          >
                            ยกเลิก
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEmployee}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>บันทึกการแก้ไขลูกจ้างและข้อร้องเรียน</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSaveEmployee}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors w-full sm:w-auto justify-center"
                        >
                          <Save className="w-4 h-4" />
                          <span>บันทึกข้อมูลลูกจ้างและข้อร้องเรียน</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Saved Employees & Individual Claims Table */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                      รายชื่อลูกจ้างและยอดเงินเรียกร้องที่บันทึกแล้ว ({employees.length} คน)
                    </span>
                    {employees.length > 1 && (
                      <span className="text-[10px] text-slate-500">
                        * ลูกจ้างลำดับที่ 1 จะทำหน้าที่เป็นตัวแทนหลัก
                      </span>
                    )}
                  </div>

                  {employees.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 bg-white/80 rounded-xl border border-dashed border-blue-200">
                      <Users className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                      <p className="font-semibold text-slate-600 text-xs">ยังไม่มีรายชื่อลูกจ้างในคำร้องนี้</p>
                      <p className="text-[11px] text-slate-400">
                        กรุณาระบุข้อมูลลูกจ้าง พร้อมหมวดหมู่ข้อร้องเรียนและจำนวนเงินด้านบน แล้วกด "บันทึกข้อมูลลูกจ้างและข้อร้องเรียน"
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[10px]">
                            <th className="py-2 px-2.5 w-10 text-center">ลำดับ</th>
                            <th className="py-2 px-2.5">ข้อมูลลูกจ้าง (ผู้ยื่นคำร้อง)</th>
                            <th className="py-2 px-2.5">ข้อร้องเรียนและจำนวนเงินรายบุคคล</th>
                            <th className="py-2 px-2.5 text-right w-32">รวมของคนนี้ (บาท)</th>
                            <th className="py-2 px-2.5 text-right w-20">จัดการ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {employees.map((emp, idx) => {
                            const empClaims = emp.claimItems || [];
                            const empTotal = empClaims.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
                            return (
                              <tr
                                key={emp.id}
                                className={`hover:bg-slate-50 transition-colors align-top ${
                                  editingEmpId === emp.id ? 'bg-amber-50/60' : ''
                                }`}
                              >
                                <td className="py-2.5 px-2.5 text-center font-bold text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="py-2.5 px-2.5">
                                  <div className="font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                                    <span>{emp.name}</span>
                                    {idx === 0 && (
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700">
                                        ผู้แทนหลัก
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5 space-x-2">
                                    {emp.position && <span>ตำแหน่ง: {emp.position}</span>}
                                    {emp.phone && <span>โทร: {emp.phone}</span>}
                                    {emp.idCard && <span className="font-mono">เลข ปชช.: {emp.idCard}</span>}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2.5">
                                  {empClaims.length === 0 ? (
                                    <span className="text-[11px] text-slate-400 italic">ยังไม่มีรายการข้อร้องเรียน</span>
                                  ) : (
                                    <div className="space-y-1">
                                      {empClaims.map((cl) => (
                                        <div key={cl.id} className="flex items-center justify-between gap-2 text-[11px]">
                                          <span className="inline-flex items-center gap-1 text-slate-700">
                                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80 font-semibold text-[10px]">
                                              {categoryTitles[cl.category]}
                                            </span>
                                            {cl.title && cl.title !== categoryTitles[cl.category] && (
                                              <span className="text-slate-500">({cl.title})</span>
                                            )}
                                          </span>
                                          <span className="font-mono font-semibold text-slate-800 shrink-0">
                                            {formatBaht(Number(cl.amount) || 0)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 px-2.5 text-right font-bold text-amber-900 font-mono whitespace-nowrap">
                                  {formatBaht(empTotal)}
                                </td>
                                <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditEmployee(emp)}
                                      className="p-1 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                      title="แก้ไขข้อมูลลูกจ้างและข้อร้องเรียนคนนี้"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteEmployee(emp.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                      title="ลบลูกจ้างคนนี้ออกจากคำร้อง"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="bg-amber-50/70 border-t border-amber-200 font-bold text-xs">
                            <td colSpan={3} className="py-2 px-2.5 text-right text-amber-900">
                              ยอดรวมเงินเรียกร้องทั้งหมด ({employees.length} คน •{' '}
                              {employees.reduce((c, emp) => c + (emp.claimItems?.length || 0), 0)} รายการ)
                            </td>
                            <td className="py-2 px-2.5 text-right text-amber-900 font-mono text-sm">
                              {formatBaht(
                                employees.reduce(
                                  (sum, emp) =>
                                    sum +
                                    (emp.claimItems || []).reduce(
                                      (s, it) => s + (Number(it.amount) || 0),
                                      0
                                    ),
                                  0
                                )
                              )}
                            </td>
                            <td />
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Employer Info Box with DBD DataWarehouse Lookup */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-indigo-600" />
                    <span>ข้อมูลนายจ้าง / สถานประกอบกิจการ (ผู้ถูกร้อง)</span>
                  </h4>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowDbdPasteBox((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        showDbdPasteBox
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                      }`}
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      <span>วางข้อมูลจากเว็บ DBD กรอกอัตโนมัติ</span>
                    </button>

                    <a
                      href="https://datawarehouse.dbd.go.th/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>เปิดเว็บ datawarehouse.dbd.go.th</span>
                    </a>
                  </div>
                </div>

                {/* DBD DataWarehouse Search Bar */}
                <div className="bg-white p-3 rounded-xl border border-indigo-200/80 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-indigo-600" />
                      <span>ค้นหาข้อมูลสถานประกอบกิจการจากฐานข้อมูล DBD DataWarehouse</span>
                    </span>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      ระบุชื่อนิติบุคคล หรือเลขทะเบียน 13 หลัก
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={dbdQuery}
                        onChange={(e) => setDbdQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleDbdSearch();
                          }
                        }}
                        placeholder="พิมพ์ชื่อบริษัท เช่น บริษัท เอสซีจี จำกัด หรือเลขนิติบุคคล 13 หลัก..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-xs text-slate-900 font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {dbdQuery.trim() && (
                        <button
                          type="button"
                          onClick={handleCopySearchQuery}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                          title="คัดลอกคำค้นหาไปใช้ในเว็บ datawarehouse.dbd.go.th"
                        >
                          {copiedQuery ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedQuery ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={dbdSearching}
                        onClick={handleDbdSearch}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-xs transition-colors flex-1 sm:flex-initial"
                      >
                        {dbdSearching ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>กำลังค้นหา...</span>
                          </>
                        ) : (
                          <>
                            <Search className="w-3.5 h-3.5" />
                            <span>ค้นหาข้อมูล</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Smart Paste Box from DBD DataWarehouse */}
                  {showDbdPasteBox && (
                    <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-indigo-950">
                          วางข้อความที่คัดลอกจากหน้าข้อมูลนิติบุคคลในเว็บ datawarehouse.dbd.go.th
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowDbdPasteBox(false)}
                          className="text-[11px] text-slate-500 hover:text-slate-800"
                        >
                          ซ่อน
                        </button>
                      </div>
                      <textarea
                        rows={4}
                        value={dbdRawText}
                        onChange={(e) => setDbdRawText(e.target.value)}
                        placeholder={`ตัวอย่าง:\nเลขทะเบียนนิติบุคคล : 01055XXXXXXXX\nชื่อนิติบุคคล : บริษัท ตัวอย่าง จำกัด\nสถานะนิติบุคคล : ยังดำเนินกิจการอยู่\nประเภทธุรกิจที่ส่งงบการเงินปีล่าสุด : การขนส่งสินค้า...\nที่ตั้งสำนักงานแห่งใหญ่ : เลขที่ ...`}
                        className="w-full p-2.5 bg-white border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-xs text-slate-800 leading-relaxed"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] text-indigo-700">
                          ระบบจะดึงชื่อบริษัท เลขทะเบียน 13 หลัก ประเภทธุรกิจ และที่ตั้งมากรอกให้อัตโนมัติ
                        </span>
                        <button
                          type="button"
                          disabled={dbdParsing}
                          onClick={handleParseDbdText}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 transition-colors shrink-0"
                        >
                          {dbdParsing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>กำลังดึงข้อมูล...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>ดึงข้อมูลกรอกอัตโนมัติ</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Error / Feedback Notice */}
                  {dbdError && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-medium leading-relaxed">{dbdError}</p>
                        <a
                          href="https://datawarehouse.dbd.go.th/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline"
                        >
                          <span>ไปที่ https://datawarehouse.dbd.go.th/</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}

                  {dbdAppliedNotice && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] flex items-center gap-2 font-semibold">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{dbdAppliedNotice}</span>
                    </div>
                  )}

                  {/* Search Results List */}
                  {dbdResults.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700">
                          ผลการค้นหา ({dbdResults.length} รายการ) — กด "เลือกใช้ข้อมูลนี้" เพื่อกรอกลงแบบฟอร์ม
                        </span>
                        <button
                          type="button"
                          onClick={() => setDbdResults([])}
                          className="text-[10px] text-slate-500 hover:text-slate-800 underline"
                        >
                          ล้างผลการค้นหา
                        </button>
                      </div>

                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {dbdResults.map((item, idx) => (
                          <div
                            key={`${item.juristicId || item.companyName}-${idx}`}
                            className="p-2.5 bg-slate-50 hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="font-bold text-slate-900 text-xs flex flex-wrap items-center gap-1.5">
                                <span>{item.companyName}</span>
                                {item.status && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                    {item.status}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
                                {item.juristicId && (
                                  <span>
                                    เลขทะเบียนนิติบุคคล: <strong className="font-mono text-slate-800">{item.juristicId}</strong>
                                  </span>
                                )}
                                {item.businessType && (
                                  <span>ประเภท: <strong className="text-slate-800">{item.businessType}</strong></span>
                                )}
                              </div>
                              {item.address && (
                                <div className="text-[11px] text-slate-500 truncate sm:whitespace-normal">
                                  ที่ตั้ง: {item.address}
                                </div>
                              )}
                              {item.sourceUrl && (
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] text-indigo-600 hover:underline"
                                >
                                  <span>อ้างอิง: {item.sourceTitle || item.sourceUrl}</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => applyDbdEntityToEmployer(item)}
                              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-2xs transition-colors shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>เลือกใช้ข้อมูลนี้</span>
                            </button>
                          </div>
                        ))}
                      </div>

                      {dbdSources.length > 0 && (
                        <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                          <span>แหล่งอ้างอิงจากฐานข้อมูล:</span>
                          {dbdSources.slice(0, 3).map((s, i) => (
                            <a
                              key={i}
                              href={s.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 hover:underline truncate max-w-[200px]"
                            >
                              {s.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">
                      ชื่อนายจ้าง / สถานประกอบกิจการ <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={employerName}
                      onChange={(e) => setEmployerName(e.target.value)}
                      placeholder="เช่น บริษัท เอสซีจี จำกัด"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      เลขทะเบียนนิติบุคคล (13 หลัก)
                    </label>
                    <input
                      type="text"
                      maxLength={17}
                      value={employerJuristicId}
                      onChange={(e) => setEmployerJuristicId(e.target.value)}
                      placeholder="01055XXXXXXXX"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      ประเภทกิจการ
                    </label>
                    <input
                      type="text"
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      placeholder="เช่น โรงงานผลิตอาหาร, โลจิสติกส์"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">
                      ที่ตั้งสถานประกอบการ
                    </label>
                    <input
                      type="text"
                      value={employerAddress}
                      onChange={(e) => setEmployerAddress(e.target.value)}
                      placeholder="เลขที่ หมู่ ซอย ถนน ตำบล อำเภอ จังหวัด"
                      className="w-full p-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      เบอร์โทรศัพท์สถานประกอบการ
                    </label>
                    <input
                      type="tel"
                      value={employerPhone}
                      onChange={(e) => setEmployerPhone(e.target.value)}
                      placeholder="เช่น 02-123-4567"
                      className="w-full p-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Grievance Details */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  รายละเอียดข้อร้องเรียน
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="ระบุข้อเท็จจริง วันที่เริ่มทำงาน วันที่ถูกเลิกจ้าง หรือพฤติการณ์ที่ไม่ได้รับความเป็นธรรม..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

            </div>
          )}

          {/* TAB 2: Statutory Timeline 60 Days (Blue) & 90 Days Extension (Red) */}
          {activeTab === 'timeline' && (
            <div className="space-y-5 text-xs">
              
              {/* Statutory Rules Explanation Banner */}
              <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl text-blue-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-700" />
                  <span>เกณฑ์กรอบระยะเวลาตามระเบียบพนักงานตรวจแรงงาน:</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  1. <strong>วันครบกำหนดระยะเวลา 60 วัน (สถานะสีน้ำเงิน)</strong>: พนักงานตรวจแรงงานมีหน้าที่ต้องดำเนินการสอบสวนข้อเท็จจริงและมีคำสั่งภายใน 60 วันนับแต่วันรับเรื่อง<br />
                  2. <strong>วันขยายระยะเวลาอีก 30 วัน รวมเป็น 90 วัน (สถานะสีแดง)</strong>: กรณีมีเหตุจำเป็นไม่อาจแล้วเสร็จได้ สามารถขออนุมัติขยายระยะเวลาได้อีกไม่เกิน 30 วัน
                </p>
              </div>

              {/* Dates Input & Calculation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Received Date */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <label className="block font-bold text-slate-800">
                    วันรับเรื่องร้องเรียน (Received Date) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={receivedDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-semibold text-slate-900"
                  />
                  <div className="text-[11px] text-slate-500">
                    วันรับเรื่อง: <strong className="text-slate-700">{formatThaiDate(receivedDate, true)}</strong>
                  </div>
                </div>

                {/* 60-Day Deadline (BLUE) */}
                <div className="bg-blue-50/80 p-4 rounded-xl border-2 border-blue-300 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-blue-900">
                    <span className="font-bold flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-blue-600" />
                      วันครบกำหนด 60 วัน (สถานะสีน้ำเงิน)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-200 text-blue-800">
                      อัตโนมัติ
                    </span>
                  </div>
                  <div className="text-lg font-bold text-blue-900 font-heading">
                    {formatThaiDate(deadline60Date, true)}
                  </div>
                  <div className="text-[11px] text-blue-700">
                    คำนวณจากวันรับเรื่อง + 60 วัน ({deadline60Date})
                  </div>
                </div>

              </div>

              {/* 30-Day Extension Toggle (RED STATUS) */}
              <div className={`p-4 sm:p-5 rounded-2xl border-2 transition-all ${
                isExtended30Days 
                  ? 'bg-rose-50/80 border-rose-300 shadow-xs' 
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${isExtended30Days ? 'bg-rose-600 animate-ping' : 'bg-slate-300'}`} />
                      <h4 className="font-bold text-slate-900 text-sm">
                        ขออนุมัติขยายระยะเวลาอีก 30 วัน รวมเป็น 90 วัน (สถานะสีแดง)
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      เปิดใช้งานเมื่อมีเหตุจำเป็น เช่น รอเอกสารบัญชีจากนายจ้าง, รอผลการสอบปากคำพยานบุคคล หรืออยู่ระหว่างส่งตรวจพิสูจน์
                    </p>
                  </div>

                  {/* Toggle Button */}
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isExtended30Days}
                      onChange={(e) => setIsExtended30Days(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                  </label>
                </div>

                {/* Extended Details Form */}
                {isExtended30Days && (
                  <div className="mt-4 pt-4 border-t border-rose-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-rose-900 mb-1">
                          วันครบกำหนด 90 วัน (สถานะสีแดง)
                        </label>
                        <div className="p-2.5 bg-white border border-rose-300 rounded-xl font-bold text-rose-800 text-sm">
                          {formatThaiDate(deadline90Date, true)}
                        </div>
                        <p className="text-[10px] text-rose-600 mt-1">
                          คำนวณจากวันรับเรื่อง + 90 วัน ({deadline90Date})
                        </p>
                      </div>

                      <div>
                        <label className="block font-bold text-rose-900 mb-1">
                          เหตุผลความจำเป็นในการขอขยายระยะเวลา <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={extensionReason}
                          onChange={(e) => setExtensionReason(e.target.value)}
                          placeholder="เช่น รอเอกสารงบดุลและรายการเดินบัญชีจากนายจ้าง"
                          className="w-full p-2.5 bg-white border border-rose-300 rounded-xl focus:ring-2 focus:ring-rose-500 text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: Status & Consideration Remarks */}
          {activeTab === 'status' && (
            <div className="space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Main Action Status Dropdown */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5 text-sm">
                    สถานะการดำเนินงาน
                  </label>
                  <select
                    value={status}
                    onChange={(e) => {
                      const newStatus = e.target.value as ComplaintStatus;
                      setStatus(newStatus);
                      if (newStatus === 'completed' && !completionNo) {
                        const clean = complaintNo.replace(/^คร\.?\s*/i, '');
                        setCompletionNo(clean || `01/${new Date().getFullYear() + 543}`);
                      }
                      if ((newStatus === 'completed' || newStatus === 'cancelled') && !completionDate) {
                        setCompletionDate(new Date().toISOString().split('T')[0]);
                      }
                    }}
                    className={`w-full p-3 rounded-xl border-2 font-bold text-sm focus:outline-none transition-all ${
                      status === 'completed'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                        : status === 'cancelled'
                          ? 'bg-slate-100 text-slate-800 border-slate-300'
                          : 'bg-amber-50 text-amber-900 border-amber-400'
                    }`}
                  >
                    <option value="in_progress">กำลังดำเนินการ (In Progress)</option>
                    <option value="completed">เรื่องเสร็จ (Completed)</option>
                    <option value="cancelled">ยกเลิกคำร้อง (Cancelled)</option>
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1">
                    เมื่อเปลี่ยนสถานะ ระบบจะส่งอีเมลแจ้งเตือนไปยัง <strong className="text-blue-600">{PRIMARY_NOTIFICATION_EMAIL}</strong> ทันที
                  </p>
                </div>

                {/* Actual Recovered Amount if Completed */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5 text-sm">
                    จำนวนเงินที่ลูกจ้างได้รับชดเชยจริง (บาท)
                  </label>
                  <input
                    type="number"
                    value={recoveredAmount}
                    onChange={(e) => setRecoveredAmount(parseFloat(e.target.value) || 0)}
                    placeholder="เช่น 120000"
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold text-sm text-emerald-700"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    ยอดเงินที่นายจ้างจ่ายเยียวยาหรือตามคำสั่งพนักงานตรวจแรงงาน
                  </p>
                </div>

              </div>

              {/* อยู่ระหว่างดำเนินการ (บันทึกเพิ่มทีละขั้นตอน + วันที่จากปฏิทิน) */}
              <div className={`p-4 rounded-xl border-2 transition-all space-y-3 ${
                status === 'in_progress'
                  ? 'bg-amber-50/70 border-amber-300'
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Clock className={`w-4 h-4 ${status === 'in_progress' ? 'text-amber-600' : 'text-slate-400'}`} />
                    <span>อยู่ระหว่างดำเนินการ</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {inProgressHistory.length > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900">
                        บันทึกแล้ว {inProgressHistory.length} ขั้นตอน
                      </span>
                    )}
                    {status === 'in_progress' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        ขั้นตอนปัจจุบัน
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      ขั้นตอนการดำเนินการ
                    </label>
                    <select
                      value={inProgressStage}
                      onChange={(e) => {
                        setInProgressStage(e.target.value as InProgressStage | '');
                        if (inProgressError) setInProgressError('');
                      }}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 text-slate-900 font-semibold"
                    >
                      <option value="">-- เลือกขั้นตอนการดำเนินการ --</option>
                      <option value="invite_1">เชิญพบครั้งที่ 1</option>
                      <option value="invite_2">เชิญพบครั้งที่ 2</option>
                      <option value="post_invitation">ปิดหนังสือเชิญพบ</option>
                      <option value="fact_finding">ประสานสอบข้อเท็จจริง</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      วันที่ (เลือกจากปฏิทิน)
                    </label>
                    <input
                      type="date"
                      value={inProgressDate}
                      onChange={(e) => setInProgressDate(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 text-slate-800"
                    />
                    {inProgressDate && (
                      <p className="text-[11px] text-amber-800 font-medium mt-1">
                        วันที่ไทย: {formatThaiDate(inProgressDate)}
                      </p>
                    )}
                  </div>
                </div>

                {inProgressError && (
                  <p className="text-[11px] font-semibold text-rose-600">{inProgressError}</p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveInProgressStep}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    {editingInProgressId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{editingInProgressId ? 'บันทึกการแก้ไขขั้นตอน' : 'บันทึกขั้นตอน'}</span>
                  </button>
                  {editingInProgressId && (
                    <button
                      type="button"
                      onClick={handleCancelEditInProgressStep}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  )}
                  <span className="text-[11px] text-slate-500">
                    สามารถกดบันทึกเพิ่มได้ทีละขั้นตอน (เช่น ขั้นตอนที่ 1 แล้วบันทึกเพิ่มขั้นตอนที่ 2)
                  </span>
                </div>

                {inProgressHistory.length > 0 && (
                  <div className="pt-2 border-t border-amber-200/80 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-700">
                      รายการขั้นตอนที่บันทึกไว้ ({inProgressHistory.length} ขั้นตอน)
                    </div>
                    <div className="space-y-1.5">
                      {inProgressHistory.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                            editingInProgressId === item.id
                              ? 'bg-amber-100/80 border-amber-400'
                              : 'bg-white border-amber-200/80'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                                <span>{IN_PROGRESS_STAGE_LABELS[item.stage]}</span>
                                {idx === inProgressHistory.length - 1 && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                    ล่าสุด
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {item.date ? `วันที่ ${formatThaiDate(item.date)}` : 'ไม่ได้ระบุวันที่'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditInProgressStep(item)}
                              className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                              title="แก้ไขขั้นตอนนี้"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInProgressStep(item.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="ลบขั้นตอนนี้"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ออกคำสั่งพนักงานตรวจแรงงานที่ */}
              <div className={`p-4 rounded-xl border-2 transition-all ${
                inspectorOrderNo.trim() || inspectorOrderDateText.trim()
                  ? 'bg-indigo-50/60 border-indigo-300'
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <FileText className={`w-4 h-4 ${inspectorOrderNo.trim() || inspectorOrderDateText.trim() ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <span>คำสั่งพนักงานตรวจแรงงาน ตามมาตรา 124</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      คำสั่งพนักงานตรวจแรงงานที่
                    </label>
                    <input
                      type="text"
                      value={inspectorOrderNo}
                      onChange={(e) => setInspectorOrderNo(e.target.value)}
                      placeholder="เช่น 15/2569"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      ลงวันที่
                    </label>
                    <input
                      type="text"
                      value={inspectorOrderDateText}
                      onChange={(e) => setInspectorOrderDateText(e.target.value)}
                      placeholder="เช่น 20 พฤศจิกายน 2569"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* ข้อมูลเรื่องเสร็จที่ และ วันที่เสร็จเรื่อง */}
              <div className={`p-4 rounded-xl border-2 transition-all ${
                status === 'completed' 
                  ? 'bg-emerald-50/70 border-emerald-300' 
                  : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <CheckCircle className={`w-4 h-4 ${status === 'completed' ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>ข้อมูลเรื่องเสร็จที่ และวันที่เสร็จเรื่อง</span>
                  </div>
                  {status === 'completed' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      ระบุเพื่อออกรายงานสรุป
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      เรื่องเสร็จที่ (ระบุเป็น ตัวเลข/ปีพ.ศ.) <span className="text-slate-400 font-normal">เช่น 12/2569</span>
                    </label>
                    <input
                      type="text"
                      value={completionNo}
                      onChange={(e) => setCompletionNo(e.target.value)}
                      placeholder="เช่น 12/2569"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      วันที่เสร็จเรื่อง
                    </label>
                    <input
                      type="date"
                      value={completionDate}
                      onChange={(e) => setCompletionDate(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Consideration Remarks (ช่องหมายเหตุประกอบการพิจารณา) */}
              <div>
                <label className="block font-bold text-slate-800 mb-1 text-sm">
                  ช่องหมายเหตุประกอบการพิจารณา (Remarks)
                </label>
                <textarea
                  rows={4}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="บันทึกข้อเท็จจริง การนัดหมายนายจ้าง ผลการเจรจาไกล่เกลี่ย หรือข้อเสนอแนะของพนักงานเจ้าหน้าที่..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800 leading-relaxed"
                />
              </div>

              {/* Legal Provisions */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  บทบัญญัติกฎหมายที่เกี่ยวข้อง / ฐานอำนาจ
                </label>
                <input
                  type="text"
                  value={legalProvisions}
                  onChange={(e) => setLegalProvisions(e.target.value)}
                  placeholder="เช่น พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 70, มาตรา 118"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Resolution Summary (If Completed or Cancelled) */}
              {(status === 'completed' || status === 'cancelled') && (
                <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-2">
                  <label className="block font-bold text-emerald-900">
                    สรุปผลการยุติเรื่อง / วิธีการแก้ไขปัญหา
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionSummary}
                    onChange={(e) => setResolutionSummary(e.target.value)}
                    placeholder="เช่น นายจ้างยอมจ่ายเงินครบถ้วนตามข้อตกลงยอมความ, ลูกจ้างขอถอนคำร้องเนื่องจากไกล่เกลี่ยได้..."
                    className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

            </div>
          )}

          {/* TAB 4: Prosecution Approval (ขออนุมัติดำเนินคดี) */}
          {activeTab === 'prosecution' && (
            <div className="space-y-4 text-xs">
              
              <div className="p-4 bg-purple-50 rounded-2xl border-2 border-purple-200 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Gavel className="w-5 h-5 text-purple-700" />
                      <h4 className="font-bold text-purple-950 text-sm">
                        ขออนุมัติดำเนินคดี (Prosecution Approval)
                      </h4>
                    </div>
                    <p className="text-[11px] text-purple-800">
                      กรณีพนักงานตรวจแรงงานมีคำสั่งแล้ว นายจ้างไม่ปฏิบัติตามคำสั่งภายในกำหนด หรือฝ่าฝืนบทบัญญัติที่มีโทษทางอาญา
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={requestProsecution}
                      onChange={(e) => setRequestProsecution(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                {requestProsecution && (
                  <div className="mt-4 pt-4 border-t border-purple-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-purple-900 mb-1">
                          สถานะการดำเนินคดี
                        </label>
                        <select
                          value={prosecutionStatus}
                          onChange={(e) => setProsecutionStatus(e.target.value as ProsecutionStatus)}
                          className="w-full p-2.5 bg-white border border-purple-300 rounded-xl font-semibold text-purple-900"
                        >
                          <option value="proposed">เสนอขออนุมัติดำเนินคดี</option>
                          <option value="approved">ได้รับอนุมัติดำเนินคดีแล้ว</option>
                          <option value="submitted_to_police">ส่งพนักงานสอบสวน / อัยการแล้ว</option>
                          <option value="dismissed">ยุติการดำเนินคดี</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-purple-900 mb-1">
                          เลขที่หนังสือเสนอขออนุมัติ
                        </label>
                        <input
                          type="text"
                          value={prosecutionDocNo}
                          onChange={(e) => setProsecutionDocNo(e.target.value)}
                          placeholder="เช่น นร. 0805/ว.145"
                          className="w-full p-2.5 bg-white border border-purple-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-purple-900 mb-1">
                        บันทึกข้อหา / ความเห็นนิติกรประกอบการขออนุมัติ
                      </label>
                      <textarea
                        rows={3}
                        value={prosecutionNotes}
                        onChange={(e) => setProsecutionNotes(e.target.value)}
                        placeholder="ระบุฐานความผิด เช่น ฝ่าฝืนคำสั่งพนักงานตรวจแรงงาน ม.124 มีโทษตาม ม.144 และระบุพยานหลักฐาน..."
                        className="w-full p-2.5 bg-white border border-purple-300 rounded-xl text-slate-800"
                      />
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 5: File Upload & Attached Documents */}
          {activeTab === 'files' && (
            <div className="space-y-4 text-xs">
              
              {/* File Upload Zone */}
              <div className="p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl space-y-3 text-center">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 mx-auto flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    อัปโหลดเอกสารหรือหลักฐานแนบในระบบ
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    รองรับไฟล์ PDF, รูปถ่าย (PNG, JPG), Word (DOCX), Excel (XLSX)
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2 max-w-md mx-auto">
                  <select
                    value={selectedAttachmentCategory}
                    onChange={(e) => setSelectedAttachmentCategory(e.target.value as FileAttachment['category'])}
                    className="p-2 bg-white border border-slate-300 rounded-xl text-xs font-medium w-full sm:w-auto"
                  >
                    <option value="complaint_form">แบบคำร้อง (คร.7)</option>
                    <option value="wage_slip">สลิปเงินเดือน/สเตทเมนต์</option>
                    <option value="contract">สัญญาจ้าง/หนังสือเลิกจ้าง</option>
                    <option value="order">คำสั่งพนักงานตรวจแรงงาน</option>
                    <option value="prosecution_doc">เอกสารขออนุมัติดำเนินคดี</option>
                    <option value="other">หลักฐานอื่นๆ</option>
                  </select>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors w-full sm:w-auto justify-center">
                    <Paperclip className="w-4 h-4" />
                    <span>เลือกไฟล์เพื่ออัปโหลด</span>
                    <input
                      type="file"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Attachment List */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-700">
                  รายการเอกสารที่แนบในสำนวน ({attachments.length} ไฟล์)
                </h4>

                {attachments.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-slate-200">
                    ยังไม่มีไฟล์แนบประกอบคำร้อง
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {attachments.map((file) => (
                      <div
                        key={file.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <div className="font-bold text-slate-800 text-xs truncate" title={file.name}>
                              {file.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {(file.size / 1024).toFixed(1)} KB • {formatThaiDate(file.uploadedAt)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {file.dataUrl ? (
                            <a
                              href={file.dataUrl}
                              download={file.name}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="ดาวน์โหลด / เปิดดูไฟล์"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          ) : (
                            <button
                              onClick={() => alert(`จำลองการเปิดไฟล์: ${file.name}`)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="ดูตัวอย่างเอกสาร"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => handleRemoveAttachment(file.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                            title="ลบไฟล์แนบ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 6: Audit Trail (บันทึกประวัติการแก้ไขและผู้ใช้งานในระบบอย่างละเอียด) */}
          {activeTab === 'audit' && isEditing && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-600" />
                  <span>บันทึกประวัติการแก้ไขและผู้ใช้งานในระบบอย่างละเอียด (Audit Trail)</span>
                </h4>
                <span className="text-[11px] text-slate-400">
                  {complaint?.auditLogs?.length || 0} รายการ
                </span>
              </div>

              <div className="divide-y divide-slate-100 bg-slate-50/50 rounded-2xl border border-slate-200 p-3 max-h-80 overflow-y-auto">
                {complaint?.auditLogs && complaint.auditLogs.length > 0 ? (
                  complaint.auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between text-slate-500 text-[11px]">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <User className="w-3 h-3 text-blue-600" />
                          {log.userName} ({log.userRole})
                        </span>
                        <span>{formatThaiDateTime(log.timestamp)}</span>
                      </div>
                      <div className="font-bold text-blue-900">{log.action}</div>
                      <div className="text-slate-600 text-[11px]">{log.details}</div>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-400">
                    ยังไม่มีประวัติการแก้ไขเพิ่มเติม
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: Email History to tossapol6868@gmail.com */}
          {activeTab === 'email' && isEditing && complaint && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-600" />
                    <span>บันทึกการส่งอีเมลแจ้งเตือนอัตโนมัติ</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    ส่งไปยังผู้รับเป้าหมาย: <strong className="text-blue-600">{PRIMARY_NOTIFICATION_EMAIL}</strong>
                  </p>
                </div>

                <button
                  onClick={() => onTriggerEmailDispatch(complaint, 'ส่งอีเมลแจ้งเตือนซ้ำโดยผู้ใช้งาน')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-semibold border border-blue-200"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ส่งอีเมลแจ้งเตือนซ้ำเดี๋ยวนี้</span>
                </button>
              </div>

              <div className="space-y-2">
                {complaint.emailLogs && complaint.emailLogs.length > 0 ? (
                  complaint.emailLogs.map((emailLog) => (
                    <div key={emailLog.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-xs">
                          {emailLog.subject}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          ส่งสำเร็จ (Sent)
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ถึง: <strong>{emailLog.recipientEmail}</strong> • วันที่: {formatThaiDateTime(emailLog.timestamp)}
                      </div>
                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg">
                        {emailLog.bodyPreview}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                    ยังไม่มีประวัติการส่งอีเมลสำหรับคำร้องนี้
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-50 p-4 sm:px-6 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {isEditing && complaint && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl">
                  <span className="text-xs font-semibold text-rose-800">ยืนยันลบคำร้อง?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete(complaint.id);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                  >
                    ลบถาวร
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 rounded-lg"
                  >
                    ยกเลิก
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบคำร้อง</span>
                </button>
              )
            )}
            <div className="text-xs text-slate-500 hidden md:block">
              {isEditing && (
                <span>สถานะ: <strong className="text-slate-700">{status}</strong></span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                onClose();
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'บันทึกการแก้ไข' : 'บันทึกคำร้องใหม่'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
