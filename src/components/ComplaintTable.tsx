import React, { useState, useMemo } from 'react';
import { Complaint, ComplaintStatus, IN_PROGRESS_STAGE_LABELS, SystemUser } from '../types/complaint';
import { DeadlineBadge } from './DeadlineBadge';
import { formatThaiDate, getComplaintDeadlineInfo, formatBaht } from '../utils/dateUtils';
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Paperclip, 
  Gavel, 
  FileText, 
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  Trash2,
  Plus,
  HardDriveDownload
} from 'lucide-react';

interface ComplaintTableProps {
  complaints: Complaint[];
  currentUser: SystemUser;
  onSelectComplaint: (complaint: Complaint) => void;
  onQuickStatusChange: (
    complaintId: string, 
    newStatus: ComplaintStatus, 
    remarkNote: string,
    completionNo?: string,
    completionDate?: string
  ) => void;
  onDeleteComplaint: (complaintId: string) => void;
  onUpdateCompletionInfo: (complaintId: string, completionNo: string, completionDate: string) => void;
  onExportCsv: () => void;
  onNewComplaint?: () => void;
  onOpenDataBackup?: () => void;
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;
}

export const ComplaintTable: React.FC<ComplaintTableProps> = ({
  complaints,
  currentUser,
  onSelectComplaint,
  onQuickStatusChange,
  onDeleteComplaint,
  onUpdateCompletionInfo,
  onExportCsv,
  onNewComplaint,
  onOpenDataBackup,
  activeFilter = 'all',
  onFilterChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<Complaint | null>(null);
  const [statusConfirmModal, setStatusConfirmModal] = useState<{
    complaint: Complaint;
    targetStatus: ComplaintStatus;
    remarkNote: string;
    completionNo: string;
    completionDate: string;
  } | null>(null);

  // Filter complaints based on active tab and search query
  const filteredList = useMemo(() => {
    return complaints.filter((c) => {
      // Tab filter
      if (activeFilter === 'in_progress' && c.status !== 'in_progress') return false;
      if (activeFilter === 'completed' && c.status !== 'completed') return false;
      if (activeFilter === 'cancelled' && c.status !== 'cancelled') return false;
      if (activeFilter === 'prosecution' && !c.requestProsecution) return false;
      
      const deadlineInfo = getComplaintDeadlineInfo(c);
      if (activeFilter === 'within_60') {
        if (c.status !== 'in_progress' || c.isExtended30Days) return false;
      }
      if (activeFilter === 'extended_90') {
        if (c.status !== 'in_progress' || !c.isExtended30Days) return false;
      }
      if (activeFilter === 'alerts') {
        if (c.status === 'completed' || c.status === 'cancelled') return false;
        if (!deadlineInfo.isNearDeadline && !deadlineInfo.isOverdue) return false;
      }

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.complaintNo.toLowerCase().includes(q) ||
        c.employeeName.toLowerCase().includes(q) ||
        c.employerName.toLowerCase().includes(q) ||
        (c.employerJuristicId && c.employerJuristicId.includes(q)) ||
        (c.employeeIdCard && c.employeeIdCard.includes(q)) ||
        c.categoryTitle.toLowerCase().includes(q) ||
        (c.employees && c.employees.some((emp) => emp.name.toLowerCase().includes(q) || (emp.idCard && emp.idCard.includes(q))))
      );
    });
  }, [complaints, activeFilter, searchQuery]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: complaints.length,
      in_progress: complaints.filter(c => c.status === 'in_progress').length,
      within_60: complaints.filter(c => c.status === 'in_progress' && !c.isExtended30Days).length,
      extended_90: complaints.filter(c => c.status === 'in_progress' && c.isExtended30Days).length,
      alerts: complaints.filter(c => {
        if (c.status === 'completed' || c.status === 'cancelled') return false;
        const info = getComplaintDeadlineInfo(c);
        return info.isNearDeadline || info.isOverdue;
      }).length,
      completed: complaints.filter(c => c.status === 'completed').length,
      cancelled: complaints.filter(c => c.status === 'cancelled').length,
      prosecution: complaints.filter(c => c.requestProsecution).length,
    };
  }, [complaints]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      
      {/* Table Navigation Tabs */}
      <div className="border-b border-slate-200 bg-slate-50/50 px-3 pt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 pb-2">
          
          <button
            onClick={() => onFilterChange?.('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeFilter === 'all'
                ? 'bg-white text-slate-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            ทั้งหมด ({tabCounts.all})
          </button>

          <button
            onClick={() => onFilterChange?.('in_progress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeFilter === 'in_progress'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
            }`}
          >
            กำลังดำเนินการ ({tabCounts.in_progress})
          </button>

          {/* 60-Day Blue Tab */}
          <button
            onClick={() => onFilterChange?.('within_60')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeFilter === 'within_60'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-blue-700 hover:bg-blue-50 border border-transparent hover:border-blue-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${activeFilter === 'within_60' ? 'bg-white' : 'bg-blue-600'}`} />
            กรอบ 60 วัน (สีน้ำเงิน) ({tabCounts.within_60})
          </button>

          {/* 90-Day Red Tab */}
          <button
            onClick={() => onFilterChange?.('extended_90')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeFilter === 'extended_90'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${activeFilter === 'extended_90' ? 'bg-white' : 'bg-rose-600 animate-pulse'}`} />
            ขยายเวลา 90 วัน (สีแดง) ({tabCounts.extended_90})
          </button>

          {/* Alerts Tab */}
          <button
            onClick={() => onFilterChange?.('alerts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeFilter === 'alerts'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-amber-700 hover:bg-amber-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            ใกล้ครบ/เกินกำหนด ({tabCounts.alerts})
          </button>

          {/* Completed Tab */}
          <button
            onClick={() => onFilterChange?.('completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeFilter === 'completed'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            เรื่องเสร็จ ({tabCounts.completed})
          </button>

          {/* Cancelled Tab */}
          <button
            onClick={() => onFilterChange?.('cancelled')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeFilter === 'cancelled'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            ยกเลิกคำร้อง ({tabCounts.cancelled})
          </button>

          {/* Prosecution Tab */}
          <button
            onClick={() => onFilterChange?.('prosecution')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeFilter === 'prosecution'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-purple-700 hover:bg-purple-50'
            }`}
          >
            <Gavel className="w-3.5 h-3.5" />
            ขออนุมัติดำเนินคดี ({tabCounts.prosecution})
          </button>

        </div>
      </div>

      {/* Search Bar & Export Controls */}
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ค้นหาเลขที่คำร้อง, ชื่อลูกจ้าง, นายจ้าง, บัตรประชาชน..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
          {onOpenDataBackup && (
            <button
              onClick={onOpenDataBackup}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-xl transition-colors shadow-2xs"
              title="บันทึกไฟล์ข้อมูลลงเครื่อง หรือเปิดไฟล์ .json ที่บันทึกไว้"
            >
              <HardDriveDownload className="w-3.5 h-3.5" />
              <span>บันทึก/เปิดไฟล์ (.json)</span>
            </button>
          )}
          <button
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs"
            title="ส่งออกข้อมูลคำร้องเรียนเป็นไฟล์ Excel / CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>ส่งออก CSV/Excel</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="w-full">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px] tracking-wider">
              <th className="py-2.5 px-2.5">เลขที่คำร้อง</th>
              <th className="py-2.5 px-2.5">ลูกจ้าง / นายจ้าง</th>
              <th className="py-2.5 px-2.5">ข้อร้องเรียน / วงเงิน</th>
              <th className="py-2.5 px-2.5">วันรับเรื่อง</th>
              <th className="py-2.5 px-2.5">กรอบระยะเวลา (60/90 วัน)</th>
              <th className="py-2.5 px-2.5">สถานะ</th>
              <th className="py-2.5 px-2.5">เรื่องเสร็จ (กรอกข้อมูล)</th>
              <th className="py-2.5 px-2 text-center">ดำเนินคดี</th>
              <th className="py-2.5 px-2 text-center">ไฟล์แนบ</th>
              <th className="py-2.5 px-2.5 text-right">ดำเนินการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-400">
                  {complaints.length === 0 ? (
                    <div className="max-w-md mx-auto space-y-3 px-4">
                      <FileText className="w-9 h-9 text-slate-300 mx-auto" />
                      <div>
                        <p className="font-bold text-sm text-slate-700">ยังไม่มีข้อมูลคำร้องเรียนในระบบ</p>
                        <p className="text-xs text-slate-500 mt-1">
                          เริ่มต้นใช้งานโดยลงทะเบียนคำร้องเรียนใหม่ หรือเปิดไฟล์ข้อมูล (.json) ที่เคยบันทึกไว้จากเครื่องของท่าน
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                        {onNewComplaint && (
                          <button
                            type="button"
                            onClick={onNewComplaint}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>ลงทะเบียนคำร้องใหม่</span>
                          </button>
                        )}
                        {onOpenDataBackup && (
                          <button
                            type="button"
                            onClick={onOpenDataBackup}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <HardDriveDownload className="w-4 h-4 text-slate-600" />
                            <span>เปิดไฟล์จากเครื่อง (.json)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-xs mx-auto space-y-2">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-medium text-slate-600">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</p>
                      <p className="text-[11px] text-slate-400">ลองเปลี่ยนคำค้นหาหรือเลือกแท็บอื่น</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              filteredList.map((complaint) => {
                const deadlineInfo = getComplaintDeadlineInfo(complaint);
                return (
                  <tr
                    key={complaint.id}
                    className="hover:bg-blue-50/30 transition-colors group"
                  >
                    {/* Complaint No */}
                    <td className="py-2.5 px-2.5 font-bold text-blue-700 whitespace-nowrap">
                      <div 
                        onClick={() => onSelectComplaint(complaint)}
                        className="cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <span>{complaint.complaintNo.replace(/^คร\.?\s*/i, '')}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal">
                        {complaint.assignedOfficer.split(' ')[1] || 'ทศพล'}
                      </div>
                    </td>

                    {/* Employee & Employer */}
                    <td className="py-2.5 px-2.5">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                        <span>{complaint.employeeName}</span>
                        {complaint.employees && complaint.employees.length > 1 && (
                          <span 
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 shrink-0"
                            title={`รายชื่อลูกจ้างทั้งหมด (${complaint.employees.length} คน):\n${complaint.employees.map((e, idx) => {
                              const empAmt = (e.claimItems || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
                              return `${idx + 1}. ${e.name}${e.position ? ` (${e.position})` : ''}${empAmt > 0 ? ` — ${formatBaht(empAmt)}` : ''}`;
                            }).join('\n')}`}
                          >
                            รวม {complaint.employees.length} คน
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[170px]" title={complaint.employerName}>
                        {complaint.employerName}
                      </div>
                    </td>

                    {/* Category & Amount */}
                    <td className="py-2.5 px-2.5">
                      <div className="text-slate-800 font-medium max-w-[210px]">{complaint.categoryTitle}</div>
                      <div className="text-[11px] font-semibold text-amber-700 font-heading">
                        {formatBaht(complaint.claimAmount)}
                      </div>
                      {complaint.employees && complaint.employees.length > 1 && complaint.employees.some((e) => e.claimItems && e.claimItems.length > 0) ? (
                        <div className="mt-1 space-y-0.5">
                          {complaint.employees.map((emp) => {
                            const empAmt = (emp.claimItems || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
                            if (empAmt === 0 && (!emp.claimItems || emp.claimItems.length === 0)) return null;
                            return (
                              <div key={emp.id} className="text-[10px] text-slate-500 flex items-center justify-between gap-1.5 max-w-[210px]">
                                <span className="truncate">• {emp.name}</span>
                                <span className="font-semibold text-slate-700 shrink-0">{formatBaht(empAmt)}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        complaint.claimItems && complaint.claimItems.length > 1 && (
                          <div className="mt-1 space-y-0.5">
                            {complaint.claimItems.map((item) => (
                              <div key={item.id} className="text-[10px] text-slate-500 flex items-center justify-between gap-1.5 max-w-[210px]">
                                <span className="truncate">• {item.title}</span>
                                <span className="font-semibold text-slate-700 shrink-0">{formatBaht(item.amount)}</span>
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </td>

                    {/* Received Date */}
                    <td className="py-2.5 px-2.5 whitespace-nowrap text-slate-600">
                      {formatThaiDate(complaint.receivedDate)}
                    </td>

                    {/* Deadline Badge (Blue 60 days / Red 90 days) */}
                    <td className="py-2.5 px-2.5">
                      <DeadlineBadge complaint={complaint} showDetails={true} />
                    </td>

                    {/* Quick Inline Status Dropdown */}
                    <td className="py-2.5 px-2.5">
                      <select
                        value={complaint.status}
                        onChange={(e) => {
                          const target = e.target.value as ComplaintStatus;
                          if (target !== complaint.status) {
                            setStatusConfirmModal({
                              complaint,
                              targetStatus: target,
                              remarkNote: complaint.remarks || '',
                              completionNo: complaint.completionNo || (target === 'completed' ? complaint.complaintNo.replace(/^คร\.?\s*/i, '') : ''),
                              completionDate: complaint.completionDate || new Date().toISOString().split('T')[0]
                            });
                          }
                        }}
                        className={`text-xs font-semibold rounded-lg px-2 py-1 border focus:outline-none transition-all cursor-pointer ${
                          complaint.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : complaint.status === 'cancelled'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}
                      >
                        <option value="in_progress">กำลังดำเนินการ</option>
                        <option value="completed">เรื่องเสร็จ</option>
                        <option value="cancelled">ยกเลิกคำร้อง</option>
                      </select>
                      {complaint.status === 'in_progress' && (complaint.inProgressHistory?.length || complaint.inProgressStage) && (
                        <div className="mt-1 text-[10px] font-medium text-amber-800 bg-amber-50/80 border border-amber-200 rounded px-1.5 py-0.5 leading-tight space-y-0.5">
                          {complaint.inProgressHistory && complaint.inProgressHistory.length > 0 ? (
                            complaint.inProgressHistory.map((step, idx) => (
                              <div key={step.id} className={idx > 0 ? 'pt-0.5 border-t border-amber-200/60' : ''}>
                                <div>{idx + 1}. {IN_PROGRESS_STAGE_LABELS[step.stage]}</div>
                                {step.date && (
                                  <div className="text-[9px] text-amber-700">
                                    {formatThaiDate(step.date)}
                                  </div>
                                )}
                              </div>
                            ))
                          ) : (
                            complaint.inProgressStage && (
                              <>
                                <div>{IN_PROGRESS_STAGE_LABELS[complaint.inProgressStage]}</div>
                                {complaint.inProgressDate && (
                                  <div className="text-[9px] text-amber-700">
                                    {formatThaiDate(complaint.inProgressDate)}
                                  </div>
                                )}
                              </>
                            )
                          )}
                        </div>
                      )}
                      {(complaint.inspectorOrderNo || complaint.inspectorOrderDateText) && (
                        <div className="mt-1 text-[10px] font-medium text-indigo-800 bg-indigo-50/80 border border-indigo-200 rounded px-1.5 py-0.5 leading-tight">
                          {complaint.inspectorOrderNo && (
                            <div>คำสั่งฯ ที่ {complaint.inspectorOrderNo}</div>
                          )}
                          {complaint.inspectorOrderDateText && (
                            <div className="text-[9px] text-indigo-700">
                              ลว. {complaint.inspectorOrderDateText}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Manual Completion Info Column */}
                    <td className="py-2 px-2">
                      <div className="flex flex-col gap-1 w-[125px]">
                        <input
                          type="text"
                          value={complaint.completionNo || ''}
                          onChange={(e) =>
                            onUpdateCompletionInfo(
                              complaint.id,
                              e.target.value,
                              complaint.completionDate || ''
                            )
                          }
                          placeholder="เลขที่ (เช่น 01/2569)"
                          className="w-full px-1.5 py-1 text-[11px] font-semibold text-slate-800 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors"
                        />
                        <input
                          type="date"
                          value={complaint.completionDate || ''}
                          onChange={(e) =>
                            onUpdateCompletionInfo(
                              complaint.id,
                              complaint.completionNo || '',
                              e.target.value
                            )
                          }
                          title="วันที่เสร็จเรื่อง"
                          className="w-full px-1.5 py-0.5 text-[10px] text-slate-600 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors"
                        />
                      </div>
                    </td>

                    {/* Prosecution Status */}
                    <td className="py-2.5 px-2 text-center whitespace-nowrap">
                      {complaint.requestProsecution ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                          <Gavel className="w-3 h-3 text-purple-600" />
                          <span>ขออนุมัติ</span>
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* Attachments */}
                    <td className="py-2.5 px-2 text-center whitespace-nowrap">
                      {complaint.attachments && complaint.attachments.length > 0 ? (
                        <button
                          onClick={() => onSelectComplaint(complaint)}
                          className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-medium"
                          title="ดูเอกสารแนบ"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>{complaint.attachments.length}</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-xs">-</span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onSelectComplaint(complaint)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>เปิด</span>
                        </button>
                        <button
                          onClick={() => setDeleteConfirmModal(complaint)}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                          title="ลบคำร้องนี้"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Quick Status Change Confirmation & Email Alert Trigger Modal */}
      {statusConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  ยืนยันการเปลี่ยนสถานะคำร้อง
                </h4>
                <p className="text-xs text-slate-500">
                  ระบบจะส่งอีเมลแจ้งเตือนไปยัง <span className="font-semibold text-blue-600">tossapol6868@gmail.com</span> ทันที
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800">
                  {statusConfirmModal.complaint.complaintNo} : {statusConfirmModal.complaint.employeeName}
                </div>
                <div className="text-slate-500 mt-1 flex items-center gap-2">
                  <span>เปลี่ยนสถานะเป็น:</span>
                  <strong className="text-blue-700 uppercase">
                    {statusConfirmModal.targetStatus === 'completed'
                      ? 'เรื่องเสร็จ (Completed)'
                      : statusConfirmModal.targetStatus === 'cancelled'
                        ? 'ยกเลิกคำร้อง (Cancelled)'
                        : 'กำลังดำเนินการ (In Progress)'}
                  </strong>
                </div>
              </div>

              {statusConfirmModal.targetStatus === 'completed' && (
                <div className="grid grid-cols-2 gap-2.5 bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
                  <div>
                    <label className="block text-emerald-950 font-bold mb-1">
                      เรื่องเสร็จที่ (ตัวเลข/ปีพ.ศ.):
                    </label>
                    <input
                      type="text"
                      value={statusConfirmModal.completionNo}
                      onChange={(e) => setStatusConfirmModal({
                        ...statusConfirmModal,
                        completionNo: e.target.value
                      })}
                      placeholder="เช่น 01/2569"
                      className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-slate-900 font-bold text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-950 font-bold mb-1">
                      วันที่เสร็จเรื่อง:
                    </label>
                    <input
                      type="date"
                      value={statusConfirmModal.completionDate}
                      onChange={(e) => setStatusConfirmModal({
                        ...statusConfirmModal,
                        completionDate: e.target.value
                      })}
                      className="w-full p-2 bg-white border border-emerald-300 rounded-lg text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  หมายเหตุประกอบการพิจารณา / บันทึกผลการดำเนินงาน:
                </label>
                <textarea
                  rows={3}
                  value={statusConfirmModal.remarkNote}
                  onChange={(e) => setStatusConfirmModal({
                    ...statusConfirmModal,
                    remarkNote: e.target.value
                  })}
                  placeholder="ระบุเหตุผลการเปลี่ยนสถานะ ผลการเจรจา หรือรายละเอียดเพื่อบันทึกประวัติ..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-[11px] flex items-center gap-2">
                <Send className="w-4 h-4 shrink-0 text-blue-600" />
                <span>
                  อีเมลแจ้งเตือนจะถูกส่งอัตโนมัติถึง <strong>tossapol6868@gmail.com</strong> พร้อมบันทึกประวัติการแก้ไขโดย <strong>{currentUser.name}</strong>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setStatusConfirmModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                ยกเลิก
              </button>
              <button
                onClick={() => {
                  onQuickStatusChange(
                    statusConfirmModal.complaint.id,
                    statusConfirmModal.targetStatus,
                    statusConfirmModal.remarkNote,
                    statusConfirmModal.completionNo,
                    statusConfirmModal.completionDate
                  );
                  setStatusConfirmModal(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
              >
                บันทึกและส่งอีเมลแจ้งเตือน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Complaint Confirmation Modal */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  ยืนยันการลบคำร้อง
                </h4>
                <p className="text-xs text-slate-500">
                  ข้อมูลคำร้องและเอกสารแนบที่ถูกลบจะไม่สามารถกู้คืนได้
                </p>
              </div>
            </div>

            <div className="py-4 space-y-2 text-xs">
              <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200">
                <div className="font-bold text-slate-900">
                  เลขที่คำร้อง: {deleteConfirmModal.complaintNo}
                </div>
                <div className="text-slate-700 mt-1">
                  ลูกจ้าง: {deleteConfirmModal.employeeName}
                </div>
                <div className="text-slate-500 mt-0.5">
                  นายจ้าง: {deleteConfirmModal.employerName}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                ยกเลิก
              </button>
              <button
                onClick={() => {
                  onDeleteComplaint(deleteConfirmModal.id);
                  setDeleteConfirmModal(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ยืนยันการลบคำร้อง</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
