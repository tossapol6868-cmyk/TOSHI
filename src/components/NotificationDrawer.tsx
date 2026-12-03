import React from 'react';
import { Complaint } from '../types/complaint';
import { getComplaintDeadlineInfo, formatThaiDate } from '../utils/dateUtils';
import { PRIMARY_NOTIFICATION_EMAIL } from '../services/emailService';
import { X, Bell, AlertTriangle, ShieldAlert, Clock, ArrowRight, ExternalLink } from 'lucide-react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  complaints: Complaint[];
  onSelectComplaint: (complaint: Complaint) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  complaints,
  onSelectComplaint,
}) => {
  if (!isOpen) return null;

  // Filter urgent alerts
  const urgentCases = complaints
    .filter((c) => c.status === 'in_progress')
    .map((c) => ({
      complaint: c,
      info: getComplaintDeadlineInfo(c),
    }))
    .filter(({ info }) => info.isNearDeadline || info.isOverdue)
    .sort((a, b) => a.info.daysRemaining - b.info.daysRemaining);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-200">
        
        {/* Drawer Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">
                ศูนย์แจ้งเตือนกรอบระยะเวลา
              </h3>
              <p className="text-[11px] text-slate-400">
                แจ้งเตือนอัตโนมัติ • อีเมล: {PRIMARY_NOTIFICATION_EMAIL}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info banner */}
        <div className="p-3 bg-blue-50/70 border-b border-blue-100 text-xs text-blue-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            ระบบจะแจ้งเตือนเมื่อคำร้องเหลือระยะเวลาน้อยกว่า <strong>7 วัน</strong> หรือ <strong>เกินกรอบระยะเวลา</strong>
          </span>
        </div>

        {/* Alert List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {urgentCases.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs space-y-2">
              <Bell className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-medium text-slate-600">ไม่มีคำร้องที่ต้องเฝ้าระวังด่วน</p>
              <p className="text-[11px] text-slate-400">ทุกสำนวนคำร้องยังอยู่ในกรอบเวลาปกติ</p>
            </div>
          ) : (
            urgentCases.map(({ complaint, info }) => (
              <div
                key={complaint.id}
                onClick={() => {
                  onSelectComplaint(complaint);
                  onClose();
                }}
                className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all hover:shadow-xs group ${
                  info.isOverdue
                    ? 'bg-rose-50/70 border-rose-200 hover:border-rose-300'
                    : 'bg-amber-50/70 border-amber-200 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    {info.isOverdue ? (
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span className="font-bold text-slate-900">
                      {complaint.complaintNo.replace(/^คร\.?\s*/i, '')}
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    info.isOverdue ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'
                  }`}>
                    {info.daysRemainingText}
                  </span>
                </div>

                <div className="font-semibold text-slate-800">
                  {complaint.employeeName}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {complaint.employerName}
                </div>

                <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                  <span className={`font-semibold ${
                    complaint.isExtended30Days ? 'text-rose-700' : 'text-blue-700'
                  }`}>
                    {complaint.isExtended30Days ? 'ขยายเวลา 90 วัน (สีแดง)' : 'กรอบ 60 วัน (สีน้ำเงิน)'}
                  </span>

                  <span className="text-slate-400 group-hover:text-blue-600 flex items-center gap-1 font-medium transition-colors">
                    <span>เปิดสำนวน</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 text-center text-xs text-slate-500">
          คำร้องที่ต้องเฝ้าระวังทั้งหมด {urgentCases.length} เรื่อง
        </div>

      </div>
    </div>
  );
};
