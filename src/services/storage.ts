/**
 * Persistent Storage & Initial Data for Labor Complaints
 */

import { Complaint, SystemUser } from '../types/complaint';
import { addDays } from '../utils/dateUtils';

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

// Helper to get relative date from today
function getRelativeDate(dayOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d.toISOString().split('T')[0];
}

const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'comp-001',
    complaintNo: '15/2569',
    employeeName: 'นายสมศักดิ์ มั่นคง และคณะ (3 คน)',
    employeeIdCard: '1-1002-00345-67-8',
    employeePhone: '081-456-7890',
    employeePosition: 'หัวหน้าแผนกคลังสินค้า',
    employees: [
      {
        id: 'emp-001-1',
        name: 'นายสมศักดิ์ มั่นคง',
        idCard: '1-1002-00345-67-8',
        phone: '081-456-7890',
        position: 'หัวหน้าแผนกคลังสินค้า',
        claimItems: [
          { id: 'c-001-1a', category: 'wage', title: 'ค่าจ้าง', amount: 55000 },
          { id: 'c-001-1b', category: 'holiday_work', title: 'ค่าทำงานในวันหยุด', amount: 10000 },
        ],
      },
      {
        id: 'emp-001-2',
        name: 'นายประสิทธิ์ ทรัพย์เจริญ',
        idCard: '3-1004-00123-45-1',
        phone: '089-112-3344',
        position: 'พนักงานขับรถโฟล์คลิฟต์',
        claimItems: [
          { id: 'c-001-2a', category: 'wage', title: 'ค่าจ้าง', amount: 45000 },
        ],
      },
      {
        id: 'emp-001-3',
        name: 'นางสาวจินตนา แก้วมณี',
        idCard: '2-1009-00789-12-3',
        phone: '086-554-9988',
        position: 'เจ้าหน้าที่บันทึกสต็อกสินค้า',
        claimItems: [
          { id: 'c-001-3a', category: 'wage', title: 'ค่าจ้าง', amount: 30000 },
          { id: 'c-001-3b', category: 'holiday_work', title: 'ค่าทำงานในวันหยุด', amount: 5000 },
        ],
      },
    ],
    employerName: 'บริษัท ทีทีแอนด์พี โลจิสติกส์ เซอร์วิส จำกัด',
    businessType: 'ขนส่งและคลังสินค้า',
    employerAddress: '88/9 หมู่ 4 นิคมอุตสาหกรรมบางปู จ.สมุทรปราการ',
    employerPhone: '02-789-0123',
    category: 'wage',
    categoryTitle: 'ค่าจ้าง, ค่าทำงานในวันหยุด',
    claimAmount: 145000,
    claimItems: [
      { id: 'c-001-1a', category: 'wage', title: 'ค่าจ้าง', amount: 55000, employeeId: 'emp-001-1', employeeName: 'นายสมศักดิ์ มั่นคง' },
      { id: 'c-001-1b', category: 'holiday_work', title: 'ค่าทำงานในวันหยุด', amount: 10000, employeeId: 'emp-001-1', employeeName: 'นายสมศักดิ์ มั่นคง' },
      { id: 'c-001-2a', category: 'wage', title: 'ค่าจ้าง', amount: 45000, employeeId: 'emp-001-2', employeeName: 'นายประสิทธิ์ ทรัพย์เจริญ' },
      { id: 'c-001-3a', category: 'wage', title: 'ค่าจ้าง', amount: 30000, employeeId: 'emp-001-3', employeeName: 'นางสาวจินตนา แก้วมณี' },
      { id: 'c-001-3b', category: 'holiday_work', title: 'ค่าทำงานในวันหยุด', amount: 5000, employeeId: 'emp-001-3', employeeName: 'นางสาวจินตนา แก้วมณี' },
    ],
    recoveredAmount: 0,
    details: 'ลูกจ้างไม่ได้รับค่าจ้างงวดประจำเดือนสิงหาคมและกันยายน 2569 รวมทั้งเงินค่าทำงานในวันหยุดนักขัตฤกษ์ โดยนายจ้างอ้างสภาพคล่องทางการเงิน',
    receivedDate: getRelativeDate(-25), // 25 days ago
    deadline60Date: addDays(getRelativeDate(-25), 60), // remaining 35 days (Blue 60-day period)
    isExtended30Days: false,
    deadline90Date: addDays(getRelativeDate(-25), 90),
    status: 'in_progress',
    remarks: 'ออกหนังสือเชิญนายจ้างมาพบครั้งที่ 1 แล้ว นายจ้างขอเลื่อนการเข้าพบนัดไกล่เกลี่ยเป็นวันที่ 22 ต.ค. 2569 นัดสอบปากคำเพิ่มเติม',
    legalProvisions: 'พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 70 (การจ่ายค่าจ้าง)',
    requestProsecution: false,
    prosecutionStatus: 'none',
    assignedOfficer: 'นิติกร ทศพล (tossapol6868@gmail.com)',
    attachments: [
      {
        id: 'att-1',
        name: 'แบบคำร้อง_คร.7_สมศักดิ์.pdf',
        size: 245000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 25 * 86400000).toISOString(),
        category: 'complaint_form',
      },
      {
        id: 'att-2',
        name: 'สลิปเงินเดือน_และสเตทเมนต์ย้อนหลัง.pdf',
        size: 512000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 24 * 86400000).toISOString(),
        category: 'wage_slip',
      }
    ],
    auditLogs: [
      {
        id: 'log-1',
        timestamp: new Date(Date.now() - 25 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'บันทึกรับคำร้องใหม่',
        details: 'รับเรื่องร้องเรียนตามแบบ คร.7 และบันทึกคำร้องเข้าสู่ระบบ กรอบระยะเวลา 60 วัน'
      }
    ],
    emailLogs: [
      {
        id: 'email-1',
        timestamp: new Date(Date.now() - 25 * 86400000).toISOString(),
        recipientEmail: 'tossapol6868@gmail.com',
        subject: '[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ คร. 15/2569: บันทึกรับคำร้องใหม่ (กำลังดำเนินการ)',
        bodyPreview: 'รับเรื่องร้องเรียน คร. 15/2569 กรอบระยะเวลา 60 วัน ครบกำหนด...',
        htmlContent: '',
        triggerEvent: 'status_changed',
        complaintId: 'comp-001',
        complaintNo: 'คร. 15/2569',
        status: 'sent'
      }
    ],
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 20 * 86400000).toISOString()
  },
  {
    id: 'comp-002',
    complaintNo: '08/2569',
    employeeName: 'นางสาววรรณา สดใส',
    employeeIdCard: '3-1005-00122-33-4',
    employeePhone: '089-112-2334',
    employeePosition: 'พนักงานฝ่ายผลิต',
    employerName: 'บริษัท ก้าวหน้าการ์เม้นท์ เอ็กซ์พอร์ต จำกัด',
    businessType: 'ผลิตเครื่องแต่งกายเพื่อการส่งออก',
    employerAddress: '124 ซอยสุขสวัสดิ์ 30 เขตราษฎร์บูรณะ กรุงเทพฯ',
    employerPhone: '02-427-8899',
    category: 'overtime',
    categoryTitle: 'ค่าล่วงเวลา',
    claimAmount: 48500,
    recoveredAmount: 0,
    details: 'นายจ้างให้ทำงานล่วงเวลาต่อเนื่องวันละ 3-4 ชั่วโมงทุกวันเสาร์-อาทิตย์ แต่จ่ายเป็นอัตราปกติไม่คิดค่าล่วงเวลา 1.5 เท่า และ 3 เท่าตามที่กฎหมายกำหนด',
    receivedDate: getRelativeDate(-54), // 54 days ago -> nearing 60 days (only 6 days remaining! Warning alert)
    deadline60Date: addDays(getRelativeDate(-54), 60),
    isExtended30Days: false,
    deadline90Date: addDays(getRelativeDate(-54), 90),
    status: 'in_progress',
    remarks: 'ใกล้ครบกำหนดกรอบเวลา 60 วัน (สีน้ำเงิน) นายจ้างขอเลื่อนส่งบันทึกการลงเวลาการทำงาน หากส่งมอบไม่ทันภายในสัปดาห์นี้จำเป็นต้องขออนุมัติขยายระยะเวลา 30 วัน',
    legalProvisions: 'พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 61 และ มาตรา 63',
    requestProsecution: false,
    prosecutionStatus: 'none',
    assignedOfficer: 'นิติกร ทศพล (tossapol6868@gmail.com)',
    attachments: [
      {
        id: 'att-3',
        name: 'ตารางบันทึกการสแกนนิ้วเข้าออกงาน.jpg',
        size: 320000,
        type: 'image/jpeg',
        uploadedAt: new Date(Date.now() - 54 * 86400000).toISOString(),
        category: 'evidence',
      }
    ],
    auditLogs: [
      {
        id: 'log-2',
        timestamp: new Date(Date.now() - 54 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'รับคำร้อง คร.7',
        details: 'บันทึกคำร้องและส่งหนังสือเชิญนายจ้างเข้าพบ'
      },
      {
        id: 'log-3',
        timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'ตรวจติดตามกรอบเวลา 60 วัน',
        details: 'ระบบแจ้งเตือนใกล้ครบกำหนด 60 วัน (เหลืออีก 6 วัน)'
      }
    ],
    emailLogs: [],
    createdAt: new Date(Date.now() - 54 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86400000).toISOString()
  },
  {
    id: 'comp-003',
    complaintNo: '04/2569',
    employeeName: 'นายพิเชษฐ์ เด่นดวง',
    employeeIdCard: '1-1009-88776-54-1',
    employeePhone: '086-778-9900',
    employeePosition: 'ผู้จัดการฝ่ายวิศวกรรม',
    employerName: 'บริษัท พีเรียด เทคโนโลยี โซลูชั่นส์ จำกัด',
    businessType: 'บริการซอฟต์แวร์และฮาร์ดแวร์อุตสาหกรรม',
    employerAddress: '555 อาคารเทคพลาซ่า ชั้น 14 ถนนเพชรบุรีตัดใหม่ แขวงบางกะปิ เขตห้วยขวาง กรุงเทพฯ',
    employerPhone: '02-654-3210',
    category: 'severance_pay',
    categoryTitle: 'ค่าชดเชยการเลิกจ้าง, ค่าจ้างแทนการบอกกล่าวล่วงหน้า',
    claimAmount: 360000,
    recoveredAmount: 0,
    details: 'ลูกจ้างทำงานมาเป็นเวลา 8 ปี ถูกเลิกจ้างโดยไม่มีความผิด ไม่มีการบอกกล่าวล่วงหน้า และนายจ้างปฏิเสธจ่ายเงินค่าชดเชย 240 วันตามกฎหมาย อ้างว่าบริษัทปิดแผนก',
    receivedDate: getRelativeDate(-68), // 68 days ago
    deadline60Date: addDays(getRelativeDate(-68), 60), // past 60 days
    isExtended30Days: true, // Extended 30 days -> Total 90 days (RED STATUS)
    extensionRequestDate: getRelativeDate(-10),
    extensionReason: 'นายจ้างยื่นคำร้องขอขยายเวลารวบรวมพยานหลักฐานและงบการเงินประกอบการปิดกิจการบางส่วน เจ้าหน้าที่อยู่ระหว่างรอผลการสอบสวนข้อเท็จจริง',
    deadline90Date: addDays(getRelativeDate(-68), 90), // remaining 22 days of 90-day period
    status: 'in_progress',
    remarks: 'อนุมัติขยายระยะเวลาออกไปอีก 30 วัน รวมเป็น 90 วัน (สถานะสีแดง) นัดหมายนายจ้างนำเอกสารบัญชีค่าจ้างมาชี้แจงข้อเท็จจริงครั้งสุดท้าย',
    legalProvisions: 'พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 17 และ มาตรา 118',
    requestProsecution: false,
    prosecutionStatus: 'none',
    assignedOfficer: 'นิติกร ทศพล (tossapol6868@gmail.com)',
    attachments: [
      {
        id: 'att-4',
        name: 'หนังสือเลิกจ้าง_ลงวันที่_บจก.พีเรียด.pdf',
        size: 180000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 68 * 86400000).toISOString(),
        category: 'contract',
      },
      {
        id: 'att-5',
        name: 'บันทึกคำสั่งอนุมัติขยายระยะเวลา_30_วัน.pdf',
        size: 340000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        category: 'order',
      }
    ],
    auditLogs: [
      {
        id: 'log-4',
        timestamp: new Date(Date.now() - 68 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'บันทึกคำร้องใหม่',
        details: 'รับเรื่องร้องเรียน คร. 04/2569'
      },
      {
        id: 'log-5',
        timestamp: new Date(Date.now() - 10 * 86400000).toISOString(),
        userName: 'หัวหน้ากลุ่มงานคุ้มครองแรงงาน สมเกียรติ',
        userRole: 'ผู้อนุมัติสำนวนและสั่งการ',
        userEmail: 'somkiat.labour@gmail.com',
        action: 'อนุมัติขยายระยะเวลา 30 วัน รวมเป็น 90 วัน (สถานะสีแดง)',
        details: 'เปลี่ยนสถานะเป็นขยายเวลา 90 วัน เนื่องจากรอเอกสารงบดุลบริษัท'
      }
    ],
    emailLogs: [
      {
        id: 'email-2',
        timestamp: new Date(Date.now() - 10 * 86400000).toISOString(),
        recipientEmail: 'tossapol6868@gmail.com',
        subject: '[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ คร. 04/2569: อนุมัติขยายเวลา 30 วัน รวม 90 วัน (สีแดง)',
        bodyPreview: 'คำร้อง คร. 04/2569 ได้รับอนุมัติขยายระยะเวลาเป็น 90 วัน...',
        htmlContent: '',
        triggerEvent: 'extended_to_90',
        complaintId: 'comp-003',
        complaintNo: 'คร. 04/2569',
        status: 'sent'
      }
    ],
    createdAt: new Date(Date.now() - 68 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 86400000).toISOString()
  },
  {
    id: 'comp-004',
    complaintNo: '02/2569',
    employeeName: 'นางสาวรัตนา พงษ์ศิริ',
    employeeIdCard: '5-1002-33441-22-9',
    employeePhone: '085-334-4556',
    employeePosition: 'พนักงานธุรการจัดซื้อ',
    employerName: 'ห้างหุ้นส่วนจำกัด แสงทองวัสดุก่อสร้าง 2020',
    businessType: 'ค้าปลีกและค้าส่งวัสดุก่อสร้าง',
    employerAddress: '42 หมู่ 2 ถนนมิตรภาพ ต.ปากช่อง อ.ปากช่อง จ.นครราชสีมา',
    employerPhone: '044-311-222',
    category: 'work_guarantee',
    categoryTitle: 'เงินประกันการทำงาน, ค่าชดเชยการเลิกจ้าง',
    claimAmount: 85000,
    recoveredAmount: 0,
    details: 'ลูกจ้างถูกให้ออกจากงานโดยไม่เป็นธรรม และนายจ้างไม่ยอมคืนเงินประกันการทำงานจำนวน 20,000 บาท รวมทั้งค้างจ่ายเงินโบนัสตามข้อตกลงสภาพการจ้าง',
    receivedDate: getRelativeDate(-86), // 86 days ago -> nearing 90-day extension limit (only 4 days left! Critical RED alert)
    deadline60Date: addDays(getRelativeDate(-86), 60),
    isExtended30Days: true,
    extensionRequestDate: getRelativeDate(-28),
    extensionReason: 'นายจ้างไม่มาตามนัด 2 ครั้ง เจ้าหน้าที่ส่งหนังสือเตือนและออกตรวจสถานประกอบกิจการ',
    deadline90Date: addDays(getRelativeDate(-86), 90),
    status: 'in_progress',
    remarks: 'วิกฤต! ใกล้ครบกำหนด 90 วัน (เหลืออีก 4 วัน) นายจ้างเพิกเฉยไม่มาพบและไม่ชี้แจง เตรียมออกคำสั่งพนักงานตรวจแรงงาน และเสนอขออนุมัติดำเนินคดี',
    legalProvisions: 'พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 10 (เงินประกัน) และ มาตรา 124',
    requestProsecution: true, // ขออนุมัติดำเนินคดี!
    prosecutionStatus: 'proposed',
    prosecutionDocNo: 'นร. 0805/ว.142',
    prosecutionNotes: 'นายจ้างฝ่าฝืนคำสั่งพนักงานตรวจแรงงาน มีเจตนาหลีกเลี่ยงกฎหมาย เสนอนิติกรขออนุมัติดำเนินคดีอาญา',
    assignedOfficer: 'นิติกร ทศพล (tossapol6868@gmail.com)',
    attachments: [
      {
        id: 'att-6',
        name: 'ใบเสร็จรับเงินค่าประกันการทำงาน.jpg',
        size: 420000,
        type: 'image/jpeg',
        uploadedAt: new Date(Date.now() - 86 * 86400000).toISOString(),
        category: 'evidence',
      },
      {
        id: 'att-7',
        name: 'บันทึกเสนอขออนุมัติดำเนินคดี_นร0805.pdf',
        size: 610000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        category: 'prosecution_doc',
      }
    ],
    auditLogs: [
      {
        id: 'log-6',
        timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'ขออนุมัติดำเนินคดี',
        details: 'ทำหนังสือเสนอขออนุมัติดำเนินคดีอาญาแก่นายจ้าง'
      }
    ],
    emailLogs: [
      {
        id: 'email-3',
        timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        recipientEmail: 'tossapol6868@gmail.com',
        subject: '[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ 02/2569: ขออนุมัติดำเนินคดีแก่นายจ้าง',
        bodyPreview: 'สำนวน 02/2569 มีการเสนอขออนุมัติดำเนินคดี...',
        htmlContent: '',
        triggerEvent: 'prosecution_approval',
        complaintId: 'comp-004',
        complaintNo: '02/2569',
        status: 'sent'
      }
    ],
    createdAt: new Date(Date.now() - 86 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    id: 'comp-005',
    complaintNo: '01/2569',
    employeeName: 'นายธนาวัฒน์ บุญครอง',
    employeeIdCard: '1-1004-99887-11-2',
    employeePhone: '081-998-1122',
    employeePosition: 'หัวหน้าช่างซ่อมบำรุง',
    employerName: 'บริษัท เคเอส ฟู้ดส์ แอนด์ เบฟเวอเรจ จำกัด',
    businessType: 'ผลิตและแปรรูปอาหารกระป๋อง',
    employerAddress: '99 นิคมอุตสาหกรรมนวนคร ต.คลองหนึ่ง อ.คลองหลวง จ.ปทุมธานี',
    employerPhone: '02-529-0099',
    category: 'wage',
    categoryTitle: 'ค่าจ้าง, ค่าชดเชยการเลิกจ้าง',
    claimAmount: 220000,
    recoveredAmount: 220000, // Recovered in full!
    details: 'ลูกจ้างถูกปิดโรงงานกะทันหัน ไม่ได้รับค่าจ้าง 2 เดือน และค่าชดเชยตามอายุงาน 5 ปี',
    receivedDate: getRelativeDate(-45),
    deadline60Date: addDays(getRelativeDate(-45), 60),
    isExtended30Days: false,
    deadline90Date: addDays(getRelativeDate(-45), 90),
    status: 'completed', // เรื่องเสร็จ
    completionNo: '01/2569', // เรื่องเสร็จที่ ตัวเลข/ปีพ.ศ.
    completionDate: getRelativeDate(-5),
    resolutionSummary: 'นายจ้างยอมรับสภาพหนี้ และโอนเงินค่าจ้างพร้อมค่าชดเชยเข้าบัญชีลูกจ้างครบถ้วน 220,000 บาท ต่อหน้าพนักงานตรวจแรงงาน',
    remarks: 'เรื่องเสร็จสิ้นแล้ว ยุติเรื่องตามระเบียบ ลูกจ้างได้รับเงินครบถ้วนและลงนามถอนคำร้องไม่ติดใจเรียกร้องอีกต่อไป',
    legalProvisions: 'พ.ร.บ. คุ้มครองแรงงาน พ.ศ. 2541 มาตรา 70 และ 118',
    requestProsecution: false,
    prosecutionStatus: 'none',
    assignedOfficer: 'นิติกร ทศพล (tossapol6868@gmail.com)',
    attachments: [
      {
        id: 'att-8',
        name: 'หลักฐานการโอนเงินชดเชย_220000บาท.pdf',
        size: 380000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        category: 'order',
      }
    ],
    auditLogs: [
      {
        id: 'log-7',
        timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
        userName: 'นิติกร ทศพล',
        userRole: 'ผู้ดูแลระบบและที่ปรึกษากฎหมาย',
        userEmail: 'tossapol6868@gmail.com',
        action: 'ปิดสำนวนเรื่องเสร็จสิ้น',
        details: 'เปลี่ยนสถานะเป็น "เรื่องเสร็จ" หลังนายจ้างชำระเงินเต็มจำนวน 220,000 บาท'
      }
    ],
    emailLogs: [
      {
        id: 'email-4',
        timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
        recipientEmail: 'tossapol6868@gmail.com',
        subject: '[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ 01/2569: เรื่องเสร็จสิ้น (Completed)',
        bodyPreview: 'คำร้อง 01/2569 ได้รับการแก้ไขเสร็จสิ้น ลูกจ้างได้รับเงิน 220,000 บาท...',
        htmlContent: '',
        triggerEvent: 'status_changed',
        complaintId: 'comp-005',
        complaintNo: '01/2569',
        status: 'sent'
      }
    ],
    createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    id: 'comp-006',
    complaintNo: '98/2568',
    employeeName: 'นางสาวดวงพร วงศ์สว่าง',
    employeeIdCard: '3-1006-77889-00-1',
    employeePhone: '083-445-6677',
    employeePosition: 'พนักงานขายหน้าร้าน',
    employerName: 'บริษัท โมเดิร์นบิวตี้ ซัพพลาย จำกัด',
    businessType: 'ค้าขายเครื่องสำอางและความงาม',
    employerAddress: '15 ซอยอารีย์สัมพันธ์ แขวงพญาไท เขตพญาไท กรุงเทพฯ',
    employerPhone: '02-279-4321',
    category: 'work_guarantee',
    categoryTitle: 'เงินประกันการทำงาน',
    claimAmount: 15000,
    recoveredAmount: 0,
    details: 'ลูกจ้างยื่นคำร้องขอคืนเงินประกัน แต่ภายหลังได้พูดคุยเจรจากับฝ่ายบุคคลของนายจ้างและได้รับเงินคืนโดยตรง จึงมายื่นขอยกเลิกคำร้อง',
    receivedDate: getRelativeDate(-30),
    deadline60Date: addDays(getRelativeDate(-30), 60),
    isExtended30Days: false,
    deadline90Date: addDays(getRelativeDate(-30), 90),
    status: 'cancelled', // ยกเลิกคำร้อง
    completionDate: getRelativeDate(-15),
    resolutionSummary: 'ลูกจ้างขอยกเลิกคำร้องด้วยตนเอง มีหนังสือขอถอนคำร้องเป็นลายลักษณ์อักษร',
    remarks: 'ยกเลิกคำร้องตามความประสงค์ของลูกจ้าง ไม่มีข้อพิพาทคงค้าง ยุติการดำเนินการ',
    legalProvisions: 'ระเบียบกรมสวัสดิการและคุ้มครองแรงงานฯ ข้อ 14',
    requestProsecution: false,
    prosecutionStatus: 'none',
    assignedOfficer: 'พนักงานตรวจแรงงาน วีระชัย',
    attachments: [
      {
        id: 'att-9',
        name: 'หนังสือขอถอนคำร้อง_ดวงพร.pdf',
        size: 195000,
        type: 'application/pdf',
        uploadedAt: new Date(Date.now() - 15 * 86400000).toISOString(),
        category: 'other',
      }
    ],
    auditLogs: [
      {
        id: 'log-8',
        timestamp: new Date(Date.now() - 15 * 86400000).toISOString(),
        userName: 'พนักงานตรวจแรงงาน วีระชัย',
        userRole: 'ผู้รับคำร้องและพนักงานเจ้าหน้าที่',
        userEmail: 'veerachai.labour@gmail.com',
        action: 'เปลี่ยนสถานะเป็นยกเลิกคำร้อง',
        details: 'บันทึกการขอถอนคำร้องของลูกจ้าง'
      }
    ],
    emailLogs: [
      {
        id: 'email-5',
        timestamp: new Date(Date.now() - 15 * 86400000).toISOString(),
        recipientEmail: 'tossapol6868@gmail.com',
        subject: '[แจ้งเตือนระบบแรงงาน] คำร้องเลขที่ คร. 98/2568: ยกเลิกคำร้อง (Cancelled)',
        bodyPreview: 'คำร้อง คร. 98/2568 มีการยกเลิกคำร้อง...',
        htmlContent: '',
        triggerEvent: 'status_changed',
        complaintId: 'comp-006',
        complaintNo: 'คร. 98/2568',
        status: 'sent'
      }
    ],
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 15 * 86400000).toISOString()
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

export function getStoredComplaints(): Complaint[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data: Complaint[] = raw ? JSON.parse(raw) : INITIAL_COMPLAINTS;
    const cleaned = data.map((c) => {
      let employees = c.employees;
      if (!employees || employees.length === 0) {
        if (c.id === 'comp-001') {
          employees = [
            { id: 'emp-001-1', name: 'นายสมศักดิ์ มั่นคง', idCard: '1-1002-00345-67-8', phone: '081-456-7890', position: 'หัวหน้าแผนกคลังสินค้า' },
            { id: 'emp-001-2', name: 'นายประสิทธิ์ ทรัพย์เจริญ', idCard: '3-1004-00123-45-1', phone: '089-112-3344', position: 'พนักงานขับรถโฟล์คลิฟต์' },
            { id: 'emp-001-3', name: 'นางสาวจินตนา แก้วมณี', idCard: '2-1009-00789-12-3', phone: '086-554-9988', position: 'เจ้าหน้าที่บันทึกสต็อกสินค้า' },
          ];
        } else if (c.employeeName) {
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
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    return cleaned;
  } catch (err) {
    console.error('Failed to load complaints from storage:', err);
    return INITIAL_COMPLAINTS;
  }
}

export function saveComplaints(complaints: Complaint[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
  } catch (err) {
    console.error('Failed to save complaints to storage:', err);
  }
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
  return DEFAULT_USERS[0]; // ทศพล พลคำมาก (นักวิชาการแรงงานชำนาญการ)
}

export function setCurrentUser(user: SystemUser): void {
  try {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Failed to set current user:', err);
  }
}

export function resetToDefaultData(): Complaint[] {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_COMPLAINTS));
  return INITIAL_COMPLAINTS;
}
