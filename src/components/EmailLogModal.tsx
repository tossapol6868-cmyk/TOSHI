import React, { useState } from 'react';
import { EmailDispatchLog, Complaint } from '../types/complaint';
import { PRIMARY_NOTIFICATION_EMAIL } from '../services/emailService';
import { formatThaiDateTime } from '../utils/dateUtils';
import { X, Mail, CheckCircle2, Copy, Send, ExternalLink } from 'lucide-react';

interface EmailLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  emailLogs: EmailDispatchLog[];
  onSendTestEmail: () => void;
}

export const EmailLogModal: React.FC<EmailLogModalProps> = ({
  isOpen,
  onClose,
  emailLogs,
  onSendTestEmail,
}) => {
  const [selectedLog, setSelectedLog] = useState<EmailDispatchLog | null>(
    emailLogs.length > 0 ? emailLogs[0] : null
  );
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyContent = () => {
    if (!selectedLog) return;
    navigator.clipboard.writeText(selectedLog.bodyPreview + '\n\n' + selectedLog.subject);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMailto = () => {
    if (!selectedLog) return;
    const mailtoUrl = `mailto:${PRIMARY_NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
      selectedLog.subject
    )}&body=${encodeURIComponent(selectedLog.bodyPreview)}`;
    window.location.href = mailtoUrl;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:px-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg">
                ระบบส่งอีเมลแจ้งเตือนผู้เกี่ยวข้อง ({PRIMARY_NOTIFICATION_EMAIL})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                บันทึกการส่งอีเมลแจ้งเตือนอัตโนมัติเมื่อสถานะคำร้องเปลี่ยนแปลง หรือใกล้ครบกำหนดกรอบเวลา
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onSendTestEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ส่งอีเมลทดสอบ</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Layout: 2 Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 flex-1 overflow-hidden">
          
          {/* Left Column: Email List */}
          <div className="border-r border-slate-200 bg-slate-50/50 p-3 overflow-y-auto max-h-[60vh] md:max-h-none space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
              ประวัติการส่ง ({emailLogs.length} ฉบับ)
            </div>

            {emailLogs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                ยังไม่มีรายการส่งอีเมล
              </div>
            ) : (
              emailLogs.map((log) => {
                const isSelected = selectedLog?.id === log.id;
                return (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`p-3 rounded-xl cursor-pointer text-xs transition-all border ${
                      isSelected
                        ? 'bg-white border-blue-400 shadow-xs ring-1 ring-blue-100'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-blue-700 text-[11px]">
                        {log.complaintNo.replace(/^คร\.?\s*/i, '')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatThaiDateTime(log.timestamp).split(' ')[0]} {formatThaiDateTime(log.timestamp).split(' ')[1]}
                      </span>
                    </div>

                    <div className="font-semibold text-slate-800 line-clamp-1">
                      {log.subject}
                    </div>

                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                      {log.bodyPreview}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="text-emerald-700 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ส่งแล้ว
                      </span>
                      <span className="text-slate-400">{log.recipientEmail}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Full Email Preview */}
          <div className="md:col-span-2 p-4 sm:p-6 overflow-y-auto flex flex-col bg-white">
            {selectedLog ? (
              <div className="space-y-4">
                
                {/* Header Information */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-slate-500">ถึง (To):</span>{' '}
                      <strong className="text-blue-700 font-bold">{selectedLog.recipientEmail}</strong>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatThaiDateTime(selectedLog.timestamp)}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500">หัวข้อ (Subject):</span>{' '}
                    <strong className="text-slate-900 font-bold">{selectedLog.subject}</strong>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      onClick={handleCopyContent}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copied ? 'คัดลอกแล้ว!' : 'คัดลอกข้อความ'}</span>
                    </button>

                    <button
                      onClick={handleMailto}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>เปิดในโปรแกรมอีเมล (Mailto)</span>
                    </button>
                  </div>
                </div>

                {/* Email Body Preview */}
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    ตัวอย่างอีเมลทางการที่ส่งถึง {PRIMARY_NOTIFICATION_EMAIL}
                  </div>
                  <div className="p-4 bg-white">
                    {selectedLog.htmlContent ? (
                      <div 
                        dangerouslySetInnerHTML={{ __html: selectedLog.htmlContent }} 
                        className="max-w-none text-xs"
                      />
                    ) : (
                      <div className="whitespace-pre-wrap text-xs text-slate-700 leading-relaxed font-sans">
                        {selectedLog.bodyPreview}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            ) : (
              <div className="m-auto text-center py-12 text-slate-400 text-xs">
                เลือกอีเมลจากรายการด้านซ้ายเพื่อดูรายละเอียด
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
