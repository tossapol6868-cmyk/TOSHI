/**
 * Types for Employee Labor Complaint Management System
 * ระบบจัดการเรื่องร้องเรียนของลูกจ้างและติดตามกรอบระยะเวลาตามกฎหมายแรงงาน
 */

export type ComplaintStatus = 'in_progress' | 'completed' | 'cancelled';

export type InProgressStage =
  | 'invite_1'        // เชิญพบครั้งที่ 1
  | 'invite_2'        // เชิญพบครั้งที่ 2
  | 'post_invitation' // ปิดหนังสือเชิญพบ
  | 'fact_finding';   // ประสานสอบข้อเท็จจริง

export const IN_PROGRESS_STAGE_LABELS: Record<InProgressStage, string> = {
  invite_1: 'เชิญพบครั้งที่ 1',
  invite_2: 'เชิญพบครั้งที่ 2',
  post_invitation: 'ปิดหนังสือเชิญพบ',
  fact_finding: 'ประสานสอบข้อเท็จจริง',
};

export interface InProgressLogItem {
  id: string;
  stage: InProgressStage;
  date: string; // YYYY-MM-DD
}

export type DeadlineStage = 
  | 'within_60'       // อยู่ในกรอบ 60 วัน (สีน้ำเงิน)
  | 'near_60'         // ใกล้ครบกำหนด 60 วัน (ภายใน 7 วัน)
  | 'extended_90'     // ขยายเวลา 30 วัน รวมเป็น 90 วัน (สีแดง)
  | 'near_90'         // ใกล้ครบกำหนด 90 วัน (ภายใน 7 วัน)
  | 'overdue_60'      // เกินกำหนด 60 วัน (แต่ยังไม่ได้ขยายเวลา)
  | 'overdue_90'      // เกินกำหนด 90 วัน
  | 'completed';      // ดำเนินการเสร็จสิ้นแล้ว

export type ComplaintCategory =
  | 'wage'                 // ค่าจ้าง
  | 'piece_rate_wage'      // ค่าจ้างตามผลงาน
  | 'overtime'             // ค่าล่วงเวลา
  | 'holiday_work'         // ค่าทำงานในวันหยุด
  | 'holiday_overtime'     // ค่าล่วงเวลาในวันหยุด
  | 'severance_pay'        // ค่าชดเชยการเลิกจ้าง
  | 'advance_notice'       // ค่าจ้างแทนการบอกกล่าวล่วงหน้า
  | 'work_guarantee'       // เงินประกันการทำงาน
  | 'minimum_wage'         // ค่าจ้างขั้นต่ำ
  | 'interest_surcharge'   // ดอกเบี้ยและเงินเพิ่ม
  | 'other';               // เงินอื่น ๆ

export interface ClaimItem {
  id: string;
  category: ComplaintCategory;
  title: string;
  amount: number;
  employeeId?: string;
  employeeName?: string;
}

export interface EmployeeItem {
  id: string;
  name: string;
  idCard?: string;
  phone?: string;
  position?: string;
  claimItems?: ClaimItem[];
}

export type ProsecutionStatus =
  | 'none'                 // ไม่ได้ดำเนินคดี
  | 'proposed'             // เสนอขออนุมัติฟ้อง/ดำเนินคดี
  | 'approved'             // อนุมัติดำเนินคดีแล้ว
  | 'submitted_to_police'  // ส่งพนักงานสอบสวน/อัยการแล้ว
  | 'dismissed';           // ยุติการดำเนินคดี

export interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  category: 'complaint_form' | 'wage_slip' | 'contract' | 'order' | 'prosecution_doc' | 'evidence' | 'other';
  dataUrl?: string; // base64 / blob URL for preview and download
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userName: string;
  userRole: string;
  userEmail: string;
  action: string;
  details: string;
  fieldChanges?: {
    field: string;
    oldValue: string;
    newValue: string;
  }[];
}

export interface EmailDispatchLog {
  id: string;
  timestamp: string;
  recipientEmail: string; // tossapol6868@gmail.com
  subject: string;
  bodyPreview: string;
  htmlContent: string;
  triggerEvent: 'status_changed' | 'extended_to_90' | 'deadline_warning' | 'prosecution_approval' | 'manual_resend';
  complaintId: string;
  complaintNo: string;
  status: 'sent' | 'pending' | 'failed';
}

export interface Complaint {
  id: string;
  complaintNo: string;           // เลขที่คำร้อง เช่น คร. 15/2569
  
  // ข้อมูลลูกจ้าง
  employeeName: string;          // ชื่อ-นามสกุล ลูกจ้าง (หรือชื่อตัวแทน/ชื่อหลัก)
  employeeIdCard?: string;       // เลขบัตรประชาชน
  employeePhone: string;         // เบอร์โทรศัพท์
  employeePosition?: string;     // ตำแหน่งงาน
  employees?: EmployeeItem[];    // รายการลูกจ้างทั้งหมด (กรณีมีลูกจ้างร่วมหลายคน)
  
  // ข้อมูลนายจ้าง
  employerName: string;          // ชื่อสถานประกอบการ / นายจ้าง
  employerJuristicId?: string;   // เลขทะเบียนนิติบุคคล 13 หลัก (จาก DBD DataWarehouse)
  businessType?: string;         // ประเภทกิจการ
  employerAddress?: string;      // ที่ตั้งสถานประกอบการ
  employerPhone?: string;        // เบอร์โทรนายจ้าง
  
  // สาระสำคัญของคำร้อง
  category: ComplaintCategory;
  categoryTitle: string;         // ชื่อหมวดหมู่เรื่องร้องเรียน
  claimAmount: number;           // จำนวนเงินที่เรียกร้องรวม (บาท)
  claimItems?: ClaimItem[];      // รายการข้อร้องเรียนหลายรายการพร้อมจำนวนเงินแต่ละรายการ
  recoveredAmount?: number;      // จำนวนเงินที่ได้รับชดเชย/จ่ายจริง (บาท)
  details: string;               // รายละเอียดข้อร้องเรียน
  
  // วันที่และกรอบระยะเวลา
  receivedDate: string;          // วันรับเรื่อง (YYYY-MM-DD)
  deadline60Date: string;        // วันครบกำหนด 60 วัน (สีน้ำเงิน)
  
  // การขยายระยะเวลา 30 วัน (รวมเป็น 90 วัน - สีแดง)
  isExtended30Days: boolean;     // ขอขยายเวลาอีก 30 วันหรือไม่
  extensionRequestDate?: string; // วันที่ขอขยายเวลา
  extensionReason?: string;      // เหตุผลการขอขยายระยะเวลา
  deadline90Date: string;        // วันครบกำหนด 90 วัน (สีแดง)
  
  // สถานะการดำเนินการ (Dropdown หลัก)
  status: ComplaintStatus;       // 'in_progress' | 'completed' | 'cancelled'
  inProgressStage?: InProgressStage; // ขั้นตอนระหว่างดำเนินการล่าสุด
  inProgressDate?: string;       // วันที่ดำเนินการตามขั้นตอนล่าสุด (YYYY-MM-DD)
  inProgressHistory?: InProgressLogItem[]; // บันทึกขั้นตอนระหว่างดำเนินการทั้งหมด
  inspectorOrderNo?: string;     // ออกคำสั่งพนักงานตรวจแรงงานที่
  inspectorOrderDateText?: string; // ลงวันที่คำสั่งพนักงานตรวจแรงงาน (ข้อความ)
  completionNo?: string;         // เรื่องเสร็จที่ (ระบุเป็น ตัวเลข/ปีพ.ศ. เช่น 12/2569)
  completionDate?: string;       // วันที่เสร็จเรื่อง (YYYY-MM-DD)
  resolutionSummary?: string;    // สรุปผลการยุติเรื่อง / วิธีการแก้ไขปัญหา
  
  // หมายเหตุประกอบการพิจารณา
  remarks: string;               // ช่องหมายเหตุประกอบการพิจารณา
  legalProvisions?: string;      // บทมาตรากฎหมายอ้างอิง (เช่น พ.ร.บ. คุ้มครองแรงงานฯ ม.118, ม.70)
  
  // ขออนุมัติดำเนินคดี
  requestProsecution: boolean;   // ขออนุมัติดำเนินคดี (true/false)
  prosecutionStatus: ProsecutionStatus;
  prosecutionDocNo?: string;     // เลขที่หนังสือเสนอขออนุมัติดำเนินคดี
  prosecutionApprovalDate?: string; // วันที่ได้รับอนุมัติ
  prosecutionNotes?: string;     // รายละเอียดข้อหา / ความเห็นนิติกร
  
  // ผู้รับผิดชอบ
  assignedOfficer: string;       // เจ้าหน้าที่ผู้รับผิดชอบสำนวน
  
  // เอกสารแนบ
  attachments: FileAttachment[];
  
  // ประวัติการแก้ไข (Audit Trail)
  auditLogs: AuditLogEntry[];
  
  // บันทึกการส่งอีเมล
  emailLogs: EmailDispatchLog[];
  
  createdAt: string;
  updatedAt: string;
}

export interface SystemUser {
  id: string;
  name: string;
  role: string;
  email: string;
  position: string;
}
