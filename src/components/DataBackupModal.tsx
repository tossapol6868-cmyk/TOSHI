import React, { useRef, useState } from 'react';
import { Complaint } from '../types/complaint';
import { buildBackupJson, parseImportedComplaintsJson } from '../services/storage';
import {
  X,
  HardDriveDownload,
  FolderOpen,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  FileJson,
} from 'lucide-react';

interface DataBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  complaints: Complaint[];
  onImportComplaints: (imported: Complaint[], mode: 'replace' | 'merge') => void;
  onExportCsv: () => void;
  onShowToast: (message: string, type?: 'success' | 'info' | 'warning', subtitle?: string) => void;
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

export const DataBackupModal: React.FC<DataBackupModalProps> = ({
  isOpen,
  onClose,
  complaints,
  onImportComplaints,
  onExportCsv,
  onShowToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    items: Complaint[];
  } | null>(null);
  const [importError, setImportError] = useState('');

  if (!isOpen) return null;

  const handleSaveToLocalFile = async () => {
    const jsonText = buildBackupJson(complaints);
    const defaultName = `labor-complaints-${new Date().toISOString().split('T')[0]}.json`;
    const pickerWindow = window as SaveFilePickerWindow;

    if (typeof pickerWindow.showSaveFilePicker === 'function') {
      try {
        const handle = await pickerWindow.showSaveFilePicker({
          suggestedName: defaultName,
          types: [
            {
              description: 'JSON Data File',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(jsonText);
        await writable.close();
        onShowToast(
          'บันทึกไฟล์ข้อมูลลงเครื่องเรียบร้อยแล้ว',
          'success',
          `บันทึกคำร้องทั้งหมด ${complaints.length} รายการลงไฟล์แล้ว`
        );
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        // Fallback to browser download if File System Access API is blocked in iframe
      }
    }

    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = defaultName;
    link.click();
    URL.revokeObjectURL(url);

    onShowToast(
      'บันทึกไฟล์ข้อมูลลงเครื่องเรียบร้อยแล้ว',
      'success',
      `ดาวน์โหลดไฟล์ ${defaultName} (${complaints.length} รายการ)`
    );
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError('');
    try {
      const text = await file.text();
      const parsed = parseImportedComplaintsJson(text);
      setPendingImport({ fileName: file.name, items: parsed });
    } catch (err) {
      setPendingImport(null);
      setImportError(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้');
    }
  };

  const confirmImport = (mode: 'replace' | 'merge') => {
    if (!pendingImport) return;
    onImportComplaints(pendingImport.items, mode);
    setPendingImport(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
              <FileJson className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base">จัดเก็บและสำรองไฟล์ข้อมูล</h3>
              <p className="text-[11px] text-slate-300">
                บันทึกข้อมูลจริงลงฐานข้อมูลเซิร์ฟเวอร์อัตโนมัติ และสำรองไฟล์ลงเครื่องหรือ GitHub
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPendingImport(null);
              setImportError('');
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
            ข้อมูลคำร้องเรียนปัจจุบันมีทั้งหมด <strong className="text-slate-900">{complaints.length}</strong> รายการ
            ระบบจะบันทึกข้อมูลจริงลงฐานข้อมูลของระบบและเบราว์เซอร์โดยอัตโนมัติ โดยไม่มีการสร้างข้อมูลจำลองเมื่อเปิดหน้าเว็บใหม่
          </div>

          {/* Save to local computer / GitHub repo file */}
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2.5">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <HardDriveDownload className="w-4 h-4 text-blue-600" />
              <span>บันทึกไฟล์ข้อมูลลงเครื่อง (.json)</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              บันทึกข้อมูลคำร้องเรียน ลูกจ้าง ข้อเรียกร้อง และไฟล์แนบทั้งหมดเป็นไฟล์ JSON ลงในคอมพิวเตอร์หรือโฟลเดอร์โปรเจกต์ GitHub ของท่าน
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveToLocalFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs transition-colors cursor-pointer"
              >
                <HardDriveDownload className="w-4 h-4" />
                <span>บันทึกไฟล์ลงเครื่อง (.json)</span>
              </button>

              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>ส่งออก Excel / CSV</span>
              </button>
            </div>
          </div>

          {/* Load / Import from local file */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-amber-600" />
              <span>เปิด / นำเข้าไฟล์ข้อมูลจากเครื่อง (.json)</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              เลือกไฟล์สำรองข้อมูล (.json) ที่เคยบันทึกไว้ เพื่อกู้คืนหรือเปิดใช้งานข้อมูลคำร้องเรียนชุดเดิม
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold transition-colors cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>เลือกไฟล์ .json จากเครื่อง</span>
            </button>

            {importError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {pendingImport && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                <div className="flex items-start gap-2 text-amber-950">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">
                      พบข้อมูลจากไฟล์ {pendingImport.fileName} ({pendingImport.items.length} รายการ)
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      กรุณาเลือกรูปแบบการนำเข้าข้อมูลด้านล่าง
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => confirmImport('merge')}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                  >
                    เพิ่มเฉพาะรายการใหม่ (รวมกับของเดิม)
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmImport('replace')}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    แทนที่ข้อมูลทั้งหมดด้วยไฟล์นี้
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
