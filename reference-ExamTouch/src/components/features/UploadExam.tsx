import React, { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Exam } from '@/types/exam';
import { generateId } from '@/lib/storage';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { toast } from 'sonner';

interface UploadExamProps {
  isOpen: boolean;
  onClose: () => void;
  onExamReady: (exam: Exam) => void;
}

const UploadExam: React.FC<UploadExamProps> = ({ isOpen, onClose, onExamReady }) => {
  const [step, setStep] = useState<'choose' | 'processing' | 'done'>('choose');
  const [progress, setProgress] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setStep('processing');

    // Convert file to base64
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1];
      const mimeType = file.type || 'image/jpeg';

      setProgress('AI đang phân tích hình ảnh...');

      const { data, error } = await supabase.functions.invoke('ocr-extract', {
        body: { imageBase64: base64, mimeType },
      });

      if (error) {
        let msg = error.message;
        if (error instanceof FunctionsHttpError) {
          try { msg = await error.context.text(); } catch {}
        }
        toast.error('Lỗi OCR: ' + msg);
        setStep('choose');
        return;
      }

      const examRaw = data?.exam;
      if (!examRaw) {
        toast.error('Không trích xuất được đề thi từ ảnh này');
        setStep('choose');
        return;
      }

      // Build proper Exam object
      const newExam: Exam = {
        id: generateId(),
        title: examRaw.title || 'Đề thi từ ảnh',
        subject: examRaw.subject || 'Toán',
        grade: examRaw.grade || 'Lớp 4',
        totalPoints: examRaw.totalPoints || 10,
        duration: examRaw.duration || 40,
        isAIGenerated: false,
        createdAt: new Date().toISOString().split('T')[0],
        sections: examRaw.sections || [],
      };

      setProgress('Đề thi đã sẵn sàng!');
      setStep('done');
      onExamReady(newExam);
    };
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">📤 Tải lên đề thi</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 active:scale-90 transition-all text-xl">✕</button>
        </div>

        <div className="p-5">
          {step === 'choose' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-500 leading-relaxed">
                Chụp ảnh hoặc chọn file đề thi. AI sẽ tự động nhận dạng và trích xuất câu hỏi.
              </p>

              <div className="space-y-3">
                {/* Camera / Gallery */}
                <button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = 'image/*';
                      fileInputRef.current.capture = 'environment' as any;
                      fileInputRef.current.click();
                    }
                  }}
                  className="w-full flex items-center gap-4 bg-blue-50 border-2 border-blue-200 rounded-2xl px-4 py-4 active:scale-[0.98] transition-all hover:border-blue-400"
                >
                  <span className="text-3xl">📷</span>
                  <div className="text-left">
                    <p className="font-bold text-blue-700">Chụp ảnh đề thi</p>
                    <p className="text-xs text-blue-400">Dùng camera điện thoại</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = 'image/*,application/pdf';
                      fileInputRef.current.removeAttribute('capture');
                      fileInputRef.current.click();
                    }
                  }}
                  className="w-full flex items-center gap-4 bg-gray-50 border-2 border-gray-200 rounded-2xl px-4 py-4 active:scale-[0.98] transition-all hover:border-gray-300"
                >
                  <span className="text-3xl">📁</span>
                  <div className="text-left">
                    <p className="font-bold text-gray-700">Chọn từ thư viện</p>
                    <p className="text-xs text-gray-400">Ảnh, PDF, DOCX...</p>
                  </div>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleInputChange}
              />

              <p className="text-[11px] text-gray-400 text-center">
                AI hỗ trợ: JPG, PNG, PDF · Tối đa 10MB
              </p>
            </div>
          )}

          {step === 'processing' && (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <div>
                <p className="font-bold text-gray-800">Đang xử lý...</p>
                <p className="text-sm text-gray-400 mt-1">{progress}</p>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="py-8 text-center space-y-4">
              <div className="text-5xl">✅</div>
              <div>
                <p className="font-bold text-gray-800">Trích xuất thành công!</p>
                <p className="text-sm text-gray-400 mt-1">Đề thi đã được thêm vào danh sách.</p>
              </div>
              <button
                onClick={onClose}
                className="bg-blue-600 text-white font-bold px-8 py-3 rounded-xl active:scale-95 transition-all"
              >
                Đóng
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadExam;
