import React from 'react';
import { SystemUser, Complaint } from '../types/complaint';
import { PRIMARY_NOTIFICATION_EMAIL } from '../services/emailService';
import { getComplaintDeadlineInfo } from '../utils/dateUtils';
import { 
  Shield, 
  Bell, 
  Plus, 
  FileText, 
  Mail, 
  HardDriveDownload
} from 'lucide-react';

interface HeaderProps {
  currentUser: SystemUser;
  onUserChange: (user: SystemUser) => void;
  complaints: Complaint[];
  onNewComplaint: () => void;
  onOpenNotifications: () => void;
  onOpenEmailLog: () => void;
  onOpenPrintReport: () => void;
  onOpenDataBackup: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  complaints,
  onNewComplaint,
  onOpenNotifications,
  onOpenEmailLog,
  onOpenPrintReport,
  onOpenDataBackup,
}) => {

  // Calculate urgent alert count
  const urgentCount = complaints.filter(c => {
    if (c.status === 'completed' || c.status === 'cancelled') return false;
    const info = getComplaintDeadlineInfo(c);
    return info.isNearDeadline || info.isOverdue;
  }).length;

  return (
    <>
      {/* Top Cover Banner */}
      <div className="relative w-full h-44 sm:h-56 overflow-hidden bg-slate-950 no-print">
        <img
          src="/assets/aistudio/S__10887202_b02ca23a.jpg"
          alt="ภาพปกสำนักงานสวัสดิการและคุ้มครองแรงงาน"
          className="w-full h-full object-cover object-[50%_28%]"
        />
        {/* Light-to-dark gradient overlay (ไล่ระดับภาพจางไปเข้ม) */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-indigo-950/30 to-slate-950/90" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/15 via-transparent to-slate-950/70" />

        <div className="absolute inset-0 w-full px-3 sm:px-5 lg:px-6 flex flex-col justify-end pb-4 sm:pb-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold text-blue-200 tracking-wide uppercase">
                สำนักงานสวัสดิการและคุ้มครองแรงงาน
              </p>
              <h2 className="text-lg sm:text-2xl font-bold text-white drop-shadow-sm leading-snug">
                ระบบจัดการเรื่องรับคำร้อง คร.7 ของลูกจ้าง
              </h2>
            </div>
            <div className="hidden sm:block text-right text-white/90">
              <div className="text-xs font-bold">ทศพล พลคำมาก</div>
              <div className="text-[11px] text-slate-300">นักวิชาการแรงงานชำนาญการ</div>
            </div>
          </div>
        </div>
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print">
        <div className="w-full px-3 sm:px-5 lg:px-6">
          <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & System Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-sm ring-2 ring-blue-100">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  ระบบจัดการเรื่องรับคำร้อง คร.7 ของลูกจ้าง
                </h1>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  กสร. 60/90 วัน
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                ติดตามกรอบเวลา 60 วัน (สีน้ำเงิน) / 90 วัน (สีแดง) • แจ้งเตือนอีเมล: <span className="font-medium text-slate-700">{PRIMARY_NOTIFICATION_EMAIL}</span>
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Quick Monthly Report Button */}
            <button
              onClick={onOpenPrintReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
              title="สรุปรายงานสถานะรายเดือนและพิมพ์รายงานราชการ"
            >
              <FileText className="w-4 h-4 text-slate-600" />
              <span className="hidden md:inline">รายงานสรุปรายเดือน</span>
            </button>

            {/* Email Dispatch History Button */}
            <button
              onClick={onOpenEmailLog}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors relative"
              title={`ตรวจสอบประวัติการส่งอีเมลเตือนไปยัง ${PRIMARY_NOTIFICATION_EMAIL}`}
            >
              <Mail className="w-4 h-4 text-blue-600" />
              <span className="hidden lg:inline">อีเมลแจ้งเตือน</span>
            </button>

            {/* Alert Bell */}
            <button
              onClick={onOpenNotifications}
              className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg border border-slate-200 transition-colors relative"
              title="รายการแจ้งเตือนใกล้ครบกำหนด / เกินกำหนด"
            >
              <Bell className="w-4 h-4" />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                  {urgentCount}
                </span>
              )}
            </button>

            {/* Static Current User Display (No Dropdown) */}
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-left">
              <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                {currentUser.name.charAt(0) || 'ท'}
              </div>
              <div className="hidden sm:block text-xs text-left">
                <div className="font-semibold text-slate-800 leading-tight">ทศพล พลคำมาก</div>
                <div className="text-[10px] text-slate-500">นักวิชาการแรงงานชำนาญการ</div>
              </div>
            </div>

            {/* Local File Save / Backup Modal Button */}
            <button
              onClick={onOpenDataBackup}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
              title="บันทึกไฟล์ลงเครื่อง / เปิดไฟล์ข้อมูล (.json)"
            >
              <HardDriveDownload className="w-4 h-4 text-slate-600" />
              <span className="hidden xl:inline">สำรองไฟล์</span>
            </button>

            {/* New Complaint CTA Button */}
            <button
              onClick={onNewComplaint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm transition-all hover:shadow"
            >
              <Plus className="w-4 h-4" />
              <span>ลงทะเบียนคำร้อง</span>
            </button>

          </div>

        </div>
      </div>
      </header>
    </>
  );
};
