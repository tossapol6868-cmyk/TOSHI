import React, { useState, useMemo } from 'react';
import { Complaint } from '../types/complaint';
import { formatThaiDate, formatBaht, getComplaintDeadlineInfo } from '../utils/dateUtils';
import { X, Printer, Download, Calendar, Shield } from 'lucide-react';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  complaints: Complaint[];
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  complaints,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  // Extract months
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    complaints.forEach((c) => {
      if (c.receivedDate) {
        set.add(c.receivedDate.substring(0, 7));
      }
    });
    return Array.from(set).sort().reverse();
  }, [complaints]);

  // Filter complaints
  const filteredComplaints = useMemo(() => {
    if (selectedMonth === 'all') return complaints;
    return complaints.filter((c) => c.receivedDate?.startsWith(selectedMonth));
  }, [complaints, selectedMonth]);

  // Compute summary stats
  const stats = useMemo(() => {
    let total = filteredComplaints.length;
    let within60 = 0;
    let extended90 = 0;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;
    let prosecutionCount = 0;
    let totalClaim = 0;
    let totalRecovered = 0;

    filteredComplaints.forEach((c) => {
      totalClaim += c.claimAmount || 0;
      totalRecovered += c.recoveredAmount || 0;
      if (c.requestProsecution) prosecutionCount++;

      if (c.status === 'completed') completed++;
      else if (c.status === 'cancelled') cancelled++;
      else {
        inProgress++;
        if (c.isExtended30Days) extended90++;
        else within60++;
      }
    });

    return {
      total,
      within60,
      extended90,
      inProgress,
      completed,
      cancelled,
      prosecutionCount,
      totalClaim,
      totalRecovered,
    };
  }, [filteredComplaints]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentThaiDate = formatThaiDate(new Date().toISOString().split('T')[0], true);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] my-auto">
        
        {/* Controls Bar (hidden during print) */}
        <div className="no-print bg-slate-900 text-white p-4 sm:px-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg">
                รายงานสรุปสถานะเรื่องร้องเรียนประจำเดือน (ฉบับพิมพ์ราชการ)
              </h3>
              <p className="text-xs text-slate-400">
                พร้อมพิมพ์ออกเป็นเอกสารกระดาษ A4 หรือบันทึกเป็น PDF ทันที
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 focus:outline-none"
            >
              <option value="all">ทุกช่วงเวลา (ข้อมูลทั้งหมด)</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  เดือน {m}
                </option>
              ))}
            </select>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>สั่งพิมพ์ / บันทึก PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Body */}
        <div className="p-8 sm:p-12 overflow-y-auto bg-white text-slate-900 text-xs leading-relaxed space-y-6 print:p-0 print:m-0">
          
          {/* Government Formal Header */}
          <div className="text-center space-y-1.5 border-b-2 border-slate-900 pb-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-slate-700 text-lg mb-1">
              กสร.
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              แบบรายงานสรุปสถานการณ์เรื่องร้องเรียนและผลการปฏิบัติงานตามกรอบระยะเวลา
            </h2>
            <p className="text-xs text-slate-700">
              กลุ่มงานสวัสดิการและคุ้มครองแรงงาน • สำนักงานสวัสดิการและคุ้มครองแรงงาน
            </p>
            <p className="text-[11px] text-slate-600">
              รายงานข้อมูล ณ วันที่ {currentThaiDate}
            </p>
          </div>

          {/* Key Summary KPI Table */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
              ๑. สรุปภาพรวมการรับเรื่องและการปฏิบัติตามกรอบระยะเวลา (60 วัน / 90 วัน)
            </h4>

            <table className="w-full border-collapse border border-slate-300 text-center text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold">
                  <th className="border border-slate-300 py-2 px-3 text-left">ตัวชี้วัด / สถานะการดำเนินงาน</th>
                  <th className="border border-slate-300 py-2 px-3 w-28">จำนวน (เรื่อง)</th>
                  <th className="border border-slate-300 py-2 px-3 w-32">สัดส่วนร้อยละ</th>
                  <th className="border border-slate-300 py-2 px-3 text-left">ข้อกำหนดตามระเบียบ</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 py-2 px-3 text-left font-semibold">
                    คำร้องเรียนทั้งหมดที่รับไว้ในรอบรายงาน
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold">{stats.total}</td>
                  <td className="border border-slate-300 py-2 px-3">100%</td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-slate-600">
                    คำร้องตามแบบ คร.7
                  </td>
                </tr>
                <tr className="bg-blue-50/50">
                  <td className="border border-slate-300 py-2 px-3 text-left font-bold text-blue-900">
                    • อยู่ในกรอบระยะเวลา 60 วัน (สถานะสีน้ำเงิน)
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold text-blue-900">{stats.within60}</td>
                  <td className="border border-slate-300 py-2 px-3">
                    {stats.total > 0 ? ((stats.within60 / stats.total) * 100).toFixed(1) : 0}%
                  </td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-blue-800">
                    กรอบเวลามาตรฐานตามกฎหมายคุ้มครองแรงงาน
                  </td>
                </tr>
                <tr className="bg-rose-50/50">
                  <td className="border border-slate-300 py-2 px-3 text-left font-bold text-rose-900">
                    • ขอขยายระยะเวลา 30 วัน รวมเป็น 90 วัน (สถานะสีแดง)
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold text-rose-900">{stats.extended90}</td>
                  <td className="border border-slate-300 py-2 px-3">
                    {stats.total > 0 ? ((stats.extended90 / stats.total) * 100).toFixed(1) : 0}%
                  </td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-rose-800">
                    ขยายเวลาเนื่องจากเหตุจำเป็นตามระเบียบ
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 py-2 px-3 text-left font-semibold text-emerald-800">
                    • เรื่องเสร็จสิ้น (ยุติเรื่อง / จ่ายเงินครบถ้วน)
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold text-emerald-800">{stats.completed}</td>
                  <td className="border border-slate-300 py-2 px-3">
                    {stats.total > 0 ? ((stats.completed / stats.total) * 100).toFixed(1) : 0}%
                  </td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-slate-600">
                    ลูกจ้างได้รับการคุ้มครองสิทธิ
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 py-2 px-3 text-left font-semibold text-slate-700">
                    • ยกเลิกคำร้อง (ถอนคำร้อง / ไกล่เกลี่ยเอง)
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold">{stats.cancelled}</td>
                  <td className="border border-slate-300 py-2 px-3">
                    {stats.total > 0 ? ((stats.cancelled / stats.total) * 100).toFixed(1) : 0}%
                  </td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-slate-600">
                    ยุติการดำเนินการตามความประสงค์ของลูกจ้าง
                  </td>
                </tr>
                <tr className="bg-purple-50/50">
                  <td className="border border-slate-300 py-2 px-3 text-left font-bold text-purple-900">
                    • ขออนุมัติดำเนินคดีแก่นายจ้าง (Prosecution)
                  </td>
                  <td className="border border-slate-300 py-2 px-3 font-bold text-purple-900">{stats.prosecutionCount}</td>
                  <td className="border border-slate-300 py-2 px-3">
                    {stats.total > 0 ? ((stats.prosecutionCount / stats.total) * 100).toFixed(1) : 0}%
                  </td>
                  <td className="border border-slate-300 py-2 px-3 text-left text-[11px] text-purple-800">
                    ส่งนิติกร/อัยการ/พนักงานสอบสวน ดำเนินคดีอาญา
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Financial Summary */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
              ๒. สรุปมูลค่าสิทธิประโยชน์ของลูกจ้าง
            </h4>
            <div className="grid grid-cols-2 gap-4 p-4 border border-slate-300 rounded-lg bg-slate-50">
              <div>
                <span className="text-slate-600">ยอดเงินที่ลูกจ้างเรียกร้องรวม:</span>{' '}
                <strong className="text-slate-900 text-sm font-bold ml-1">{formatBaht(stats.totalClaim)}</strong>
              </div>
              <div>
                <span className="text-slate-600">ยอดเงินที่ลูกจ้างได้รับชดเชยแล้ว:</span>{' '}
                <strong className="text-emerald-700 text-sm font-bold ml-1">{formatBaht(stats.totalRecovered)}</strong>
              </div>
            </div>
          </div>

          {/* Detailed Complaint List */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
              ๓. บัญชีรายละเอียดสำนวนคำร้องเรียน
            </h4>

            <table className="w-full border-collapse border border-slate-300 text-left text-[11px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-bold">
                  <th className="border border-slate-300 p-2 w-24">เลขที่คำร้อง</th>
                  <th className="border border-slate-300 p-2">ลูกจ้าง / นายจ้าง</th>
                  <th className="border border-slate-300 p-2">ประเด็นร้องเรียน</th>
                  <th className="border border-slate-300 p-2 w-24">วันรับเรื่อง</th>
                  <th className="border border-slate-300 p-2 w-32">กรอบเวลา (น้ำเงิน 60 / แดง 90)</th>
                  <th className="border border-slate-300 p-2 w-24">สถานะ</th>
                  <th className="border border-slate-300 p-2">หมายเหตุประกอบการพิจารณา</th>
                </tr>
              </thead>
              <tbody>
                {filteredComplaints.map((c) => {
                  const deadlineInfo = getComplaintDeadlineInfo(c);
                  return (
                    <tr key={c.id}>
                      <td className="border border-slate-300 p-2 font-bold">{c.complaintNo.replace(/^คร\.?\s*/i, '')}</td>
                      <td className="border border-slate-300 p-2">
                        <div className="font-semibold">
                          {c.employeeName}
                          {c.employees && c.employees.length > 1 && (
                            <span className="text-[10px] text-blue-700 font-bold ml-1">
                              (รวม {c.employees.length} คน)
                            </span>
                          )}
                        </div>
                        {c.employees && c.employees.length > 1 && c.employees.some((e) => e.claimItems && e.claimItems.length > 0) && (
                          <div className="mt-1 space-y-0.5 text-[10px] text-slate-600">
                            {c.employees.map((emp, idx) => {
                              const empAmt = (emp.claimItems || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
                              return (
                                <div key={emp.id}>
                                  {idx + 1}. {emp.name}: <span className="font-semibold">{formatBaht(empAmt)}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 mt-0.5">{c.employerName}</div>
                      </td>
                      <td className="border border-slate-300 p-2">
                        <div>{c.categoryTitle}</div>
                        <div className="text-[10px] text-slate-600 font-semibold">{formatBaht(c.claimAmount)}</div>
                      </td>
                      <td className="border border-slate-300 p-2">{formatThaiDate(c.receivedDate)}</td>
                      <td className="border border-slate-300 p-2">
                        {c.isExtended30Days ? (
                          <div className="text-rose-700 font-bold">
                            ขยาย 90 วัน: {formatThaiDate(c.deadline90Date)}
                          </div>
                        ) : (
                          <div className="text-blue-700 font-bold">
                            กรอบ 60 วัน: {formatThaiDate(c.deadline60Date)}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500">{deadlineInfo.daysRemainingText}</div>
                      </td>
                      <td className="border border-slate-300 p-2 font-semibold">
                        {c.status === 'completed'
                          ? 'เรื่องเสร็จ'
                          : c.status === 'cancelled'
                            ? 'ยกเลิกคำร้อง'
                            : 'กำลังดำเนินการ'}
                      </td>
                      <td className="border border-slate-300 p-2 text-[10px]">
                        {c.remarks || '-'}
                        {c.requestProsecution && (
                          <div className="text-purple-700 font-bold mt-0.5">
                            [ขออนุมัติดำเนินคดี: {c.prosecutionDocNo || 'อยู่ระหว่างเสนอ'}]
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Official Sign-Off Section */}
          <div className="pt-8 grid grid-cols-2 gap-8 text-center text-xs">
            <div className="space-y-6">
              <p>ลงชื่อ..............................................................</p>
              <p>
                ( ทศพล พลคำมาก )<br />
                นักวิชาการแรงงานชำนาญการ / ผู้จัดทำรายงาน
              </p>
            </div>

            <div className="space-y-6">
              <p>ลงชื่อ..............................................................</p>
              <p>
                ( .............................................................. )<br />
                ผู้อำนวยการกลุ่มงานสวัสดิการและคุ้มครองแรงงาน
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
