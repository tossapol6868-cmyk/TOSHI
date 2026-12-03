/**
 * Date calculations and Thai Buddhist Era formatters
 */

import { Complaint, DeadlineStage } from '../types/complaint';

// Thai month abbreviations
const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
];

const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

/**
 * Add days to a given YYYY-MM-DD string
 */
export function addDays(dateStr: string, days: number): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

/**
 * Format ISO date string (YYYY-MM-DD) into Thai Buddhist Era string
 * e.g., "2026-10-15" -> "15 ต.ค. 2569"
 */
export function formatThaiDate(dateStr?: string | null, includeFullMonth = false): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length < 3) return dateStr;
  
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  
  const thaiYear = year + 543;
  const monthName = includeFullMonth 
    ? (THAI_MONTHS_FULL[month] || '') 
    : (THAI_MONTHS_SHORT[month] || '');
  
  return `${day} ${monthName} ${thaiYear}`;
}

/**
 * Format datetime to Thai format with time
 */
export function formatThaiDateTime(dateTimeStr?: string | null): string {
  if (!dateTimeStr) return '-';
  const date = new Date(dateTimeStr);
  if (isNaN(date.getTime())) return dateTimeStr;
  
  const thaiYear = date.getFullYear() + 543;
  const monthName = THAI_MONTHS_SHORT[date.getMonth()];
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${day} ${monthName} ${thaiYear} เวลา ${hours}:${minutes} น.`;
}

/**
 * Calculate difference in days between two dates (target - current)
 * Positive: days remaining in future
 * Negative: overdue
 */
export function getDaysRemaining(targetDateStr: string, currentDate = new Date()): number {
  if (!targetDateStr) return 0;
  const target = new Date(targetDateStr);
  // Set both to midnight for exact day diff
  target.setHours(0, 0, 0, 0);
  const current = new Date(currentDate);
  current.setHours(0, 0, 0, 0);
  
  const diffTime = target.getTime() - current.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Compute the deadline stage and remaining days for a complaint
 */
export function getComplaintDeadlineInfo(complaint: Complaint, referenceDate = new Date()) {
  if (complaint.status === 'completed' || complaint.status === 'cancelled') {
    const label = complaint.status === 'completed' 
      ? 'เรื่องเสร็จสิ้น' 
      : 'ยกเลิกคำร้อง';
    return {
      stage: 'completed' as DeadlineStage,
      isCompleted: true,
      label,
      daysRemaining: 0,
      activeDeadlineDate: complaint.isExtended30Days ? complaint.deadline90Date : complaint.deadline60Date,
      isNearDeadline: false,
      isOverdue: false,
      badgeColor: complaint.status === 'completed' ? 'emerald' : 'slate',
    };
  }

  const isExtended = complaint.isExtended30Days;
  const activeDeadline = isExtended ? complaint.deadline90Date : complaint.deadline60Date;
  const daysRem = getDaysRemaining(activeDeadline, referenceDate);
  const isOverdue = daysRem < 0;
  const isNear = daysRem >= 0 && daysRem <= 7; // within 7 days

  let stage: DeadlineStage = 'within_60';

  if (isExtended) {
    if (isOverdue) {
      stage = 'overdue_90';
    } else if (isNear) {
      stage = 'near_90';
    } else {
      stage = 'extended_90';
    }
  } else {
    if (isOverdue) {
      stage = 'overdue_60';
    } else if (isNear) {
      stage = 'near_60';
    } else {
      stage = 'within_60';
    }
  }

  return {
    stage,
    isCompleted: false,
    isExtended,
    activeDeadlineDate: activeDeadline,
    daysRemaining: daysRem,
    isNearDeadline: isNear,
    isOverdue,
    daysRemainingText: isOverdue 
      ? `เกินกำหนด ${Math.abs(daysRem)} วัน`
      : daysRem === 0 
        ? 'ครบกำหนดวันนี้!' 
        : `เหลืออีก ${daysRem} วัน`,
    // Color coding according to user requirement:
    // 60-day period -> Blue (สีน้ำเงิน)
    // 90-day extension -> Red (สีแดง)
    theme: isExtended ? 'red' : 'blue',
  };
}

/**
 * Get category label in Thai
 */
export function getCategoryLabel(category: string): string {
  const map: Record<string, string> = {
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
  return map[category] || category;
}

/**
 * Format currency in Thai Baht format
 */
export function formatBaht(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 ฿';
  return `${amount.toLocaleString('th-TH')} ฿`;
}
