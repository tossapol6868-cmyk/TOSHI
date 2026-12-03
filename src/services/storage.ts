/**
 * Persistent Storage for Labor Complaints
 * จัดเก็บข้อมูลจริงในฐานข้อมูลเซิร์ฟเวอร์ + LocalStorage + ไฟล์สำรองบนเครื่อง (.json)
 * ไม่มีการสร้างข้อมูลจำลอง (mock data) อัตโนมัติเมื่อโหลดหน้าเว็บ
 */

import { Complaint, SystemUser } from '../types/complaint';

const STORAGE_KEY = 'thai_labor_complaints_v1';
const CURRENT_USER_KEY = 'thai_labor_current_user_v1';

export const DEFAULT_USERS: SystemUser[] = [
  {
    id: 'user-1',
    name: 'ทศพล พลคำมาก',
    position: 'นักวิชาการแรงงานชำนาญการ',
    role: 'ผู้ดูแลระบบและนักวิชาการแรงงาน',
    email: 'tossapol6868@gmail.com'
  },
  {
    id: 'user-2',
    name: 'พนักงานตรวจแรงงาน วีระชัย',
    position: 'พนักงานตรวจแรงงานปฏิบัติการ',
    role: 'ผู้รับคำร้องและพนักงานเจ้าหน้าที่',
    email: 'veerachai.labour@gmail.com'
  },
  {
    id: 'user-3',
    name: 'หัวหน้ากลุ่มงานคุ้มครองแรงงาน สมเกียรติ',
    position: 'นักวิชาการแรงงานชำนาญการพิเศษ',
    role: 'ผู้อนุมัติสำนวนและสั่งการ',
    email: 'somkiat.labour@gmail.com'
  }
];

export function formatComplaintNo(no: string): string {
  if (!no) return '';
  return no.replace(/^คร\.?\s*/i, '').trim();
}

const LEGACY_CATEGORY_MAP: Record<string, Complaint['category']> = {
  wage_unpaid: 'wage',
  overtime_holiday: 'overtime',
  unfair_termination: 'other',
  welfare_fund: 'work_guarantee',
  work_conditions: 'other',
};

export function cleanComplaintRecord(c: Complaint): Complaint {
  let employees = c.employees;
  if ((!employees || employees.length === 0) && c.employeeName) {
    employees = [
      {
        id: 'emp-' + c.id,
        name: c.employeeName,
        idCard: c.employeeIdCard,
        phone: c.employeePhone,
        position: c.employeePosition,
      },
    ];
  }

  return {
    ...c,
    complaintNo: formatComplaintNo(c.complaintNo),
    employees,
    category: LEGACY_CATEGORY_MAP[c.category] || c.category,
    claimItems: c.claimItems?.map((item) => ({
      ...item,
      category: LEGACY_CATEGORY_MAP[item.category] || item.category,
    })),
    status: (c.status as string) === 'revocation_lawsuit' ? 'in_progress' : c.status,
  };
}

export function getStoredComplaints(): Complaint[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.map(cleanComplaintRecord);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    return cleaned;
  } catch (err) {
    console.error('Failed to load complaints from storage:', err);
    return [];
  }
}

export function saveComplaints(complaints: Complaint[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
  } catch (err) {
    console.error('Failed to save complaints to storage:', err);
  }
}

export async function fetchServerComplaints(): Promise<{ exists: boolean; complaints: Complaint[] } | null> {
  try {
    const res = await fetch('/api/complaints');
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data?.complaints) ? data.complaints.map(cleanComplaintRecord) : [];
    return {
      exists: Boolean(data?.exists),
      complaints: list,
    };
  } catch (err) {
    console.error('Failed to fetch complaints from server:', err);
    return null;
  }
}

export async function saveServerComplaints(complaints: Complaint[]): Promise<boolean> {
  try {
    const res = await fetch('/api/complaints', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ complaints }),
    });
    return res.ok;
  } catch (err) {
    console.error('Failed to sync complaints to server:', err);
    return false;
  }
}

export function buildBackupJson(complaints: Complaint[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      count: complaints.length,
      complaints,
    },
    null,
    2
  );
}

export function parseImportedComplaintsJson(rawText: string): Complaint[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('ไฟล์ที่เลือกไม่ใช่ไฟล์ JSON ที่ถูกต้อง');
  }

  const rawArray = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { complaints?: unknown[] }).complaints)
      ? (parsed as { complaints: unknown[] }).complaints
      : null;

  if (!rawArray) {
    throw new Error('ไม่พบรายการข้อมูลคำร้องเรียนในไฟล์นี้');
  }

  const validItems = rawArray.filter(
    (item): item is Complaint =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as Complaint).id === 'string' &&
          typeof (item as Complaint).complaintNo === 'string'
      )
  );

  if (rawArray.length > 0 && validItems.length === 0) {
    throw new Error('โครงสร้างข้อมูลในไฟล์ไม่ตรงกับรูปแบบระบบคำร้องเรียน');
  }

  return validItems.map(cleanComplaintRecord);
}

export function getCurrentUser(): SystemUser {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.email === 'tossapol6868@gmail.com' || parsed.id === 'user-1') {
        parsed.name = 'ทศพล พลคำมาก';
        parsed.position = 'นักวิชาการแรงงานชำนาญการ';
        parsed.role = 'ผู้ดูแลระบบและนักวิชาการแรงงาน';
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_USERS[0];
}

export function setCurrentUser(user: SystemUser): void {
  try {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Failed to set current user:', err);
  }
}
