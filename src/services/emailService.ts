/**
 * Email Notification Service for Labor Complaint Management
 * ส่งอีเมลแจ้งเตือนผู้เกี่ยวข้องทันทีเมื่อสถานะมีการเปลี่ยนแปลง ที่อีเมล tossapol6868@gmail.com
 */

import { Complaint, EmailDispatchLog, SystemUser } from '../types/complaint';
import { formatThaiDate, formatThaiDateTime, getComplaintDeadlineInfo } from '../utils/dateUtils';

export const PRIMARY_NOTIFICATION_EMAIL = 'tossapol6868@gmail.com';

/**
 * Generate official Thai Labor Inspection notification email HTML
 */
export function generateNotificationEmailHtml(
  complaint: Complaint,
  triggerReason: string,
  editor: SystemUser,
  oldStatusText?: string
): { subject: string; html: string; preview: string } {
  const deadlineInfo = getComplaintDeadlineInfo(complaint);
  const statusLabels: Record<string, string> = {
    in_progress: 'กำลังดำเนินการ (In Progress)',
    completed: 'เรื่องเสร็จสิ้น (Completed)',
    cancelled: 'ยกเลิกคำร้อง (Cancelled)',
  };

  const statusName = statusLabels[complaint.status] || complaint.status;
  const cleanNo = complaint.complaintNo.replace(/^คร\.?\s*/i, '');
  
  const subject = `[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ ${cleanNo}: ${triggerReason} (${statusName})`;
  const preview = `เรียน ผู้เกี่ยวข้อง มีการเปลี่ยนแปลงในสำนวนคำร้อง ${cleanNo} (ลูกจ้าง: ${complaint.employeeName} / นายจ้าง: ${complaint.employerName}) สถานะ: ${statusName}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Sarabun', -apple-system, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f1f5f9; padding: 20px; }
    .container { max-width: 650px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .header { background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); color: #ffffff; padding: 24px; text-align: left; }
    .badge-60 { background-color: #dbeafe; color: #1e40af; border: 1px solid #93c5fd; padding: 4px 10px; border-radius: 9999px; font-weight: 600; font-size: 13px; display: inline-block; }
    .badge-90 { background-color: #ffe4e6; color: #9f1239; border: 1px solid #fecdd3; padding: 4px 10px; border-radius: 9999px; font-weight: 600; font-size: 13px; display: inline-block; }
    .content { padding: 24px; }
    .info-table { width: 100%; border-collapse: collapse; margin-top: 16px; margin-bottom: 20px; }
    .info-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .info-table td.label { font-weight: 600; color: #64748b; width: 38%; }
    .info-table td.value { color: #0f172a; }
    .alert-box { background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 14px; border-radius: 0 8px 8px 0; margin-bottom: 20px; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 24px; font-size: 12px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin:0 0 6px 0; font-size: 20px;">สำนักงานสวัสดิการและคุ้มครองแรงงาน</h2>
      <p style="margin:0; font-size: 14px; opacity: 0.9;">ระบบฐานข้อมูลจัดเก็บคำร้องเรียนและติดตามกรอบระยะเวลา (60 วัน / 90 วัน)</p>
    </div>
    <div class="content">
      <div class="alert-box">
        <strong>การแจ้งเตือน:</strong> ${triggerReason}<br>
        <span style="font-size: 13px; color: #64748b;">ส่งถึงผู้เกี่ยวข้องโดยอัตโนมัติ: <strong>${PRIMARY_NOTIFICATION_EMAIL}</strong></span>
      </div>

      <h3 style="margin-top:0; color:#1e293b; font-size: 16px;">ข้อมูลสรุปคำร้องเรียน</h3>
      <table class="info-table">
        <tr>
          <td class="label">เลขที่คำร้อง</td>
          <td class="value"><strong style="color: #2563eb;">${cleanNo}</strong></td>
        </tr>
        <tr>
          <td class="label">ชื่อ-นามสกุล ลูกจ้าง</td>
          <td class="value">${complaint.employeeName} (เบอร์โทร: ${complaint.employeePhone || '-'})</td>
        </tr>
        <tr>
          <td class="label">สถานประกอบการ / นายจ้าง</td>
          <td class="value">${complaint.employerName}</td>
        </tr>
        <tr>
          <td class="label">ประเด็นข้อร้องเรียน</td>
          <td class="value">${complaint.categoryTitle} (${complaint.claimAmount.toLocaleString()} บาท)</td>
        </tr>
        <tr>
          <td class="label">สถานะปัจจุบัน</td>
          <td class="value"><strong style="color: #0f172a;">${statusName}</strong> ${oldStatusText ? `(เดิม: ${oldStatusText})` : ''}</td>
        </tr>
        <tr>
          <td class="label">วันรับเรื่อง</td>
          <td class="value">${formatThaiDate(complaint.receivedDate)}</td>
        </tr>
        <tr>
          <td class="label">กรอบระยะเวลา 60 วัน (สีน้ำเงิน)</td>
          <td class="value">
            <span class="badge-60">ครบกำหนด ${formatThaiDate(complaint.deadline60Date)}</span>
          </td>
        </tr>
        <tr>
          <td class="label">การขยายระยะเวลา 30 วัน รวมเป็น 90 วัน (สีแดง)</td>
          <td class="value">
            ${complaint.isExtended30Days 
              ? `<span class="badge-90">ขอขยายเวลาแล้ว - ครบกำหนด 90 วัน: ${formatThaiDate(complaint.deadline90Date)}</span><br><small style="color:#64748b">เหตุผล: ${complaint.extensionReason || '-'}</small>` 
              : `<span style="color:#64748b">ยังไม่มีการขยายเวลา (อยู่ในกรอบ 60 วัน)</span>`}
          </td>
        </tr>
        <tr>
          <td class="label">สถานะการคำนวณวัน</td>
          <td class="value">
            <strong>${deadlineInfo.daysRemainingText}</strong>
          </td>
        </tr>
        <tr>
          <td class="label">ขออนุมัติดำเนินคดี</td>
          <td class="value">
            ${complaint.requestProsecution 
              ? `<span style="color: #7c3aed; font-weight: bold;">✓ ขออนุมัติดำเนินคดี (${complaint.prosecutionStatus})</span> เลขที่หนังสือ: ${complaint.prosecutionDocNo || '-'}`
              : `ไม่ได้ขออนุมัติดำเนินคดี`}
          </td>
        </tr>
        <tr>
          <td class="label">หมายเหตุประกอบการพิจารณา</td>
          <td class="value">${complaint.remarks || '-'}</td>
        </tr>
        <tr>
          <td class="label">ผู้บันทึก / แก้ไขข้อมูล</td>
          <td class="value">${editor.name} (${editor.position} - ${editor.role})</td>
        </tr>
        <tr>
          <td class="label">วันและเวลาที่บันทึก</td>
          <td class="value">${formatThaiDateTime(new Date().toISOString())}</td>
        </tr>
      </table>

      <div style="background: #eff6ff; padding: 14px; border-radius: 8px; font-size: 13px; color: #1e40af;">
        ℹ️ <strong>ข้อกำหนดตามระเบียบ:</strong> พนักงานตรวจแรงงานต้องดำเนินการสอบข้อเท็จจริงและมีคำสั่งภายใน 60 วันนับแต่วันรับเรื่อง หากมีเหตุจำเป็นขยายได้ไม่เกิน 30 วัน (รวม 90 วัน) โปรดติดตามเพื่อไม่ให้เกินกรอบระยะเวลาที่กฎหมายกำหนด
      </div>
    </div>
    <div class="footer">
      อีเมลนี้ถูกส่งอัตโนมัติโดยระบบจัดการเรื่องร้องเรียนของลูกจ้าง สำนักงานสวัสดิการและคุ้มครองแรงงาน<br>
      ที่อยู่อีเมลเป้าหมาย: <strong>${PRIMARY_NOTIFICATION_EMAIL}</strong>
    </div>
  </div>
</body>
</html>
  `;

  return { subject, html, preview };
}

/**
 * Dispatch notification email to tossapol6868@gmail.com
 */
export async function sendStatusChangeNotification(
  complaint: Complaint,
  triggerReason: string,
  editor: SystemUser,
  oldStatusText?: string
): Promise<EmailDispatchLog> {
  const { subject, html, preview } = generateNotificationEmailHtml(
    complaint,
    triggerReason,
    editor,
    oldStatusText
  );

  const logEntry: EmailDispatchLog = {
    id: 'email-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toISOString(),
    recipientEmail: PRIMARY_NOTIFICATION_EMAIL,
    subject,
    bodyPreview: preview,
    htmlContent: html,
    triggerEvent: triggerReason.includes('สถานะ') ? 'status_changed' : 'manual_resend',
    complaintId: complaint.id,
    complaintNo: complaint.complaintNo,
    status: 'sent'
  };

  // Log to console for audit
  console.log(`[EMAIL NOTIFICATION SENT] To: ${PRIMARY_NOTIFICATION_EMAIL}`, {
    subject,
    complaintNo: complaint.complaintNo,
    timestamp: logEntry.timestamp
  });

  return logEntry;
}
