import React from 'react';
import { Complaint } from '../types/complaint';
import { getComplaintDeadlineInfo, formatThaiDate } from '../utils/dateUtils';
import { Clock, AlertTriangle, CheckCircle2, XCircle, ShieldAlert, Calendar } from 'lucide-react';

interface DeadlineBadgeProps {
  complaint: Complaint;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const DeadlineBadge: React.FC<DeadlineBadgeProps> = ({
  complaint,
  showDetails = false,
  size = 'md'
}) => {
  const info = getComplaintDeadlineInfo(complaint);

  // Status Completed
  if (complaint.status === 'completed') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>เรื่องเสร็จสิ้น</span>
      </div>
    );
  }

  // Status Cancelled
  if (complaint.status === 'cancelled') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
        <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span>ยกเลิกคำร้อง</span>
      </div>
    );
  }

  // Active: 60-day period (Blue - สถานะสีน้ำเงิน) vs 90-day extended (Red - สถานะสีแดง)
  const isExtended = complaint.isExtended30Days;
  const isOverdue = info.isOverdue;
  const isNear = info.isNearDeadline;

  // Visual classes according to user requirement:
  // 60 days -> Blue (สีน้ำเงิน)
  // 90 days extension -> Red (สีแดง)
  const colorClasses = isExtended
    ? isOverdue
      ? 'bg-rose-100 text-rose-800 border-rose-300 ring-2 ring-rose-400'
      : isNear
        ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
        : 'bg-rose-50 text-rose-700 border-rose-200'
    : isOverdue
      ? 'bg-blue-100 text-blue-900 border-blue-400 ring-2 ring-rose-400'
      : isNear
        ? 'bg-blue-100 text-blue-800 border-blue-300'
        : 'bg-blue-50 text-blue-700 border-blue-200';

  const dotColor = isExtended ? 'bg-rose-500' : 'bg-blue-600';

  return (
    <div className="flex flex-col gap-1 items-start">
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${colorClasses}`}>
        {isOverdue ? (
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        ) : isNear ? (
          <AlertTriangle className={`w-3.5 h-3.5 ${isExtended ? 'text-rose-600' : 'text-blue-600'} shrink-0`} />
        ) : (
          <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0`} />
        )}
        
        <span className="font-semibold">
          {isExtended ? 'ขยายเวลา 90 วัน (สีแดง)' : 'กรอบ 60 วัน (สีน้ำเงิน)'}
        </span>
        
        <span className="text-[11px] opacity-80 border-l pl-1.5 ml-0.5 border-current">
          {info.daysRemainingText}
        </span>
      </div>

      {showDetails && (
        <div className="text-[11px] text-slate-500 flex items-center gap-1 pl-0.5">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>ครบ: {formatThaiDate(info.activeDeadlineDate)}</span>
        </div>
      )}
    </div>
  );
};
