import React, { useMemo, useState } from 'react';
import { Complaint } from '../types/complaint';
import { formatBaht, formatThaiDate, getComplaintDeadlineInfo, getCategoryLabel } from '../utils/dateUtils';
import { 
  FileText, 
  Clock, 
  AlertOctagon, 
  CheckCircle, 
  XCircle, 
  Gavel, 
  TrendingUp, 
  Coins, 
  Calendar,
  AlertTriangle,
  ArrowUpRight,
  Filter
} from 'lucide-react';

interface DashboardViewProps {
  complaints: Complaint[];
  onSelectComplaint: (complaint: Complaint) => void;
  onFilterChange?: (filterStatus: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  complaints,
  onSelectComplaint,
  onFilterChange
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  // Extract unique available months from complaints
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    complaints.forEach(c => {
      if (c.receivedDate) {
        set.add(c.receivedDate.substring(0, 7)); // YYYY-MM
      }
    });
    return Array.from(set).sort().reverse();
  }, [complaints]);

  // Filter complaints by month if selected
  const filteredComplaints = useMemo(() => {
    if (selectedMonth === 'all') return complaints;
    return complaints.filter(c => c.receivedDate?.startsWith(selectedMonth));
  }, [complaints, selectedMonth]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = filteredComplaints.length;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;
    let within60 = 0;
    let extended90 = 0;
    let nearDeadline = 0;
    let overdue = 0;
    let prosecutionCount = 0;
    let totalClaimAmount = 0;
    let totalRecoveredAmount = 0;

    const urgentCases: { complaint: Complaint; info: ReturnType<typeof getComplaintDeadlineInfo> }[] = [];
    const categoryMap = new Map<string, { key: string; label: string; amount: number; itemCount: number; complaintIds: Set<string> }>();

    const addCategoryAmount = (key: string, label: string, amount: number, complaintId: string) => {
      const existing = categoryMap.get(key);
      if (existing) {
        existing.amount += amount;
        existing.itemCount += 1;
        existing.complaintIds.add(complaintId);
      } else {
        categoryMap.set(key, {
          key,
          label,
          amount,
          itemCount: 1,
          complaintIds: new Set([complaintId]),
        });
      }
    };

    filteredComplaints.forEach(c => {
      totalClaimAmount += c.claimAmount || 0;
      totalRecoveredAmount += c.recoveredAmount || 0;

      if (c.claimItems && c.claimItems.length > 0) {
        c.claimItems.forEach((item) => {
          const label = item.category === 'other' && item.title.trim()
            ? item.title.trim()
            : getCategoryLabel(item.category);
          const key = item.category === 'other' ? `other:${label}` : item.category;
          addCategoryAmount(key, label, Number(item.amount) || 0, c.id);
        });
      } else {
        addCategoryAmount(c.category, getCategoryLabel(c.category), c.claimAmount || 0, c.id);
      }

      if (c.requestProsecution) {
        prosecutionCount++;
      }

      if (c.status === 'completed') {
        completed++;
      } else if (c.status === 'cancelled') {
        cancelled++;
      } else {
        inProgress++;
        const info = getComplaintDeadlineInfo(c);

        if (c.isExtended30Days) {
          extended90++;
        } else {
          within60++;
        }

        if (info.isNearDeadline) {
          nearDeadline++;
          urgentCases.push({ complaint: c, info });
        } else if (info.isOverdue) {
          overdue++;
          urgentCases.push({ complaint: c, info });
        }
      }
    });

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const categorySummary = Array.from(categoryMap.values())
      .map((entry) => ({
        key: entry.key,
        label: entry.label,
        amount: entry.amount,
        itemCount: entry.itemCount,
        caseCount: entry.complaintIds.size,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      total,
      inProgress,
      completed,
      cancelled,
      within60,
      extended90,
      nearDeadline,
      overdue,
      prosecutionCount,
      totalClaimAmount,
      totalRecoveredAmount,
      completionRate,
      urgentCases,
      categorySummary
    };
  }, [filteredComplaints]);

  // Format month label in Thai
  const getThaiMonthLabel = (yyyyMm: string) => {
    if (yyyyMm === 'all') return 'ทุกช่วงเวลา (สะสม)';
    const [year, month] = yyyyMm.split('-');
    const mIndex = parseInt(month, 10) - 1;
    const thaiMonths = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    return `${thaiMonths[mIndex]} ${parseInt(year, 10) + 543}`;
  };

  return (
    <div className="space-y-6">
      
      {/* Top Bar with Monthly Filter and Summary Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
            <h2 className="text-lg font-bold text-slate-800">
              แดชบอร์ดสรุปรายงานสถานะรายเดือน
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            สรุปข้อมูลสถิติเรื่องร้องเรียน กรอบระยะเวลา 60 วัน (สีน้ำเงิน), 90 วัน (สีแดง) และการดำเนินคดี
          </p>
        </div>

        {/* Month Selector Dropdown */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-medium text-slate-600">ประจำเดือน:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          >
            <option value="all">ทุกช่วงเวลา (ข้อมูลทั้งหมด)</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {getThaiMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
        
        {/* Total */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold text-slate-600">คำร้องทั้งหมด</span>
            <FileText className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          <div className="text-[11px] text-slate-500 mt-1">เรื่องในระบบ</div>
        </div>

        {/* 60-Day Statutory Limit (BLUE - สีน้ำเงิน) */}
        <div 
          onClick={() => onFilterChange?.('within_60')}
          className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 shadow-xs hover:border-blue-300 cursor-pointer transition-all hover:shadow-xs group"
        >
          <div className="flex items-center justify-between text-blue-700 mb-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              กรอบ 60 วัน (น้ำเงิน)
            </span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-900">{stats.within60}</div>
          <div className="text-[11px] text-blue-700/80 mt-1 font-medium flex items-center justify-between">
            <span>ระยะเวลามาตรฐาน</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>

        {/* 90-Day Extension (RED - สีแดง) */}
        <div 
          onClick={() => onFilterChange?.('extended_90')}
          className="bg-rose-50/70 p-4 rounded-xl border border-rose-200 shadow-xs hover:border-rose-300 cursor-pointer transition-all hover:shadow-xs group"
        >
          <div className="flex items-center justify-between text-rose-700 mb-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
              ขยายเวลา 90 วัน (แดง)
            </span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-900">{stats.extended90}</div>
          <div className="text-[11px] text-rose-700/80 mt-1 font-medium flex items-center justify-between">
            <span>ขยายเวลาเพิ่ม 30 วัน</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>

        {/* In Progress */}
        <div 
          onClick={() => onFilterChange?.('in_progress')}
          className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 shadow-xs hover:border-amber-300 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-xs font-semibold">กำลังดำเนินการ</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-900">{stats.inProgress}</div>
          <div className="text-[11px] text-amber-700/80 mt-1">อยู่ระหว่างตรวจสอบ</div>
        </div>

        {/* Completed */}
        <div 
          onClick={() => onFilterChange?.('completed')}
          className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 shadow-xs hover:border-emerald-300 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-xs font-semibold">เรื่องเสร็จ</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-900">{stats.completed}</div>
          <div className="text-[11px] text-emerald-700/80 mt-1">สำเร็จ {stats.completionRate}%</div>
        </div>

        {/* Cancelled */}
        <div 
          onClick={() => onFilterChange?.('cancelled')}
          className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">ยกเลิกคำร้อง</span>
            <XCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-700">{stats.cancelled}</div>
          <div className="text-[11px] text-slate-500 mt-1">ถอน/ยุติคำร้อง</div>
        </div>

        {/* Prosecution */}
        <div 
          onClick={() => onFilterChange?.('prosecution')}
          className="bg-purple-50/70 p-4 rounded-xl border border-purple-200 shadow-xs hover:border-purple-300 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between text-purple-700 mb-2">
            <span className="text-xs font-bold">ขออนุมัติดำเนินคดี</span>
            <Gavel className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-900">{stats.prosecutionCount}</div>
          <div className="text-[11px] text-purple-700/80 mt-1">ส่งฟ้อง/ดำเนินคดี</div>
        </div>

      </div>

      {/* Financial Overview & Urgent Alert Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Urgent Attention Needed Banner */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                รายการที่ต้องเฝ้าระวัง / ใกล้ครบกำหนดกรอบเวลา
              </h3>
            </div>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
              {stats.urgentCases.length} รายการ
            </span>
          </div>

          {stats.urgentCases.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              ✓ ไม่พบคำร้องที่ใกล้ครบกำหนดหรือเกินกรอบเวลา ทุกสำนวนดำเนินการอยู่ในเกณฑ์ปกติ
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-3 max-h-56 overflow-y-auto">
              {stats.urgentCases.map(({ complaint, info }) => (
                <div
                  key={complaint.id}
                  onClick={() => onSelectComplaint(complaint)}
                  className="py-2.5 px-2 hover:bg-slate-50 rounded-lg cursor-pointer flex items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      complaint.isExtended30Days ? 'bg-rose-500' : 'bg-blue-600'
                    }`} />
                    <div>
                      <div className="font-bold text-slate-800 flex items-center gap-2">
                        <span>{complaint.complaintNo.replace(/^คร\.?\s*/i, '')}</span>
                        <span className="text-slate-500 font-normal">| {complaint.employeeName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {complaint.employerName} • {complaint.categoryTitle}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className={`font-bold ${
                      info.isOverdue ? 'text-rose-600' : 'text-amber-600'
                    }`}>
                      {info.daysRemainingText}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      ครบ: {formatThaiDate(info.activeDeadlineDate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Financial Claim vs Recovery Card */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-200 text-xs font-semibold mb-3">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>สรุปมูลค่าสิทธิประโยชน์และค่าชดเชย</span>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-xs text-slate-400">จำนวนเงินที่ลูกจ้างเรียกร้องรวม</div>
                <div className="text-2xl font-bold text-amber-300 font-heading">
                  {formatBaht(stats.totalClaimAmount)}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">จำนวนเงินที่ลูกจ้างได้รับการเยียวยาแล้ว</div>
                <div className="text-xl font-bold text-emerald-400 font-heading">
                  {formatBaht(stats.totalRecoveredAmount)}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-700/60 mt-4 text-[11px] text-slate-400 flex items-center justify-between">
            <span>อัตราความสำเร็จในการยุติเรื่อง:</span>
            <span className="text-white font-bold text-xs">{stats.completionRate}%</span>
          </div>
        </div>

      </div>

      {/* Category Amount Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">
              สรุปยอดเงินเรียกร้องแยกตามหมวดหมู่ข้อร้องเรียน
            </h3>
          </div>
          <div className="text-xs text-slate-600">
            ยอดรวมทั้งหมด:{' '}
            <strong className="text-amber-700 font-heading text-sm">
              {formatBaht(stats.totalClaimAmount)}
            </strong>
          </div>
        </div>

        {stats.categorySummary.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            ยังไม่มีข้อมูลข้อร้องเรียนในช่วงเวลาที่เลือก
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.categorySummary.map((cat) => {
              const percent = stats.totalClaimAmount > 0
                ? Math.round((cat.amount / stats.totalClaimAmount) * 100)
                : 0;
              return (
                <div
                  key={cat.key}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 leading-snug">
                      {cat.label}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                      {cat.caseCount} คำร้อง ({cat.itemCount} รายการ)
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-bold text-amber-700 font-heading">
                      {formatBaht(cat.amount)}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {percent}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(percent, 2))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
