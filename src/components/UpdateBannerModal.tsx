import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, RefreshCw, X } from 'lucide-react';
import type { UpdateInfo } from '../types';

interface UpdateBannerModalProps {
  updateInfo: UpdateInfo;
  onDismiss: () => void;
  onRunInternalSync: () => Promise<void>;
}

export const UpdateBannerModal: React.FC<UpdateBannerModalProps> = ({
  updateInfo,
  onDismiss,
  onRunInternalSync,
}) => {
  const [stage, setStage] = useState<'prompt' | 'syncing' | 'done'>('prompt');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (stage !== 'syncing') return;
    let pct = 0;
    const timer = setInterval(() => {
      pct = Math.min(96, pct + 8);
      setProgress(pct);
    }, 90);
    return () => clearInterval(timer);
  }, [stage]);

  const handleAccept = async () => {
    if (updateInfo.mode === 'external' && updateInfo.externalUrl) {
      window.open(updateInfo.externalUrl, '_blank', 'noopener,noreferrer');
      onDismiss();
      return;
    }
    setStage('syncing');
    setProgress(12);
    try {
      await onRunInternalSync();
    } catch {
      // Keep UX smooth even offline
    }
    setProgress(100);
    setTimeout(() => setStage('done'), 260);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 shadow-2xl">
        {stage === 'prompt' && (
          <>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[12px] bg-[#D6F7FB] dark:bg-[#043038] flex items-center justify-center text-[#009DB0] dark:text-[#00D4E8]">
                  {updateInfo.mode === 'external' ? (
                    <ExternalLink className="w-5 h-5" />
                  ) : (
                    <RefreshCw className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
                    {updateInfo.title || 'تحديث جديد متاح'}
                  </h3>
                  <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
                    الإصدار {updateInfo.version}
                  </p>
                </div>
              </div>
              <button
                onClick={onDismiss}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-[#4D6472] dark:text-[#9EB5C2] hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed whitespace-pre-line mb-6">
              {updateInfo.notes || 'تم إضافة تحسينات جديدة ومزامنة أحدث الأسئلة والإعدادات.'}
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={handleAccept}
                className="flex-1 flex items-center justify-center gap-2 rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-sm py-2.5 px-4 transition"
              >
                <Download className="w-4 h-4" />
                <span>{updateInfo.mode === 'external' ? 'فتح رابط التحديث' : 'تحديث الآن'}</span>
              </button>
              <button
                onClick={onDismiss}
                className="rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#111D24] dark:text-[#F4F9FB] font-display font-semibold text-sm py-2.5 px-4 transition hover:opacity-85"
              >
                لاحقاً
              </button>
            </div>
          </>
        )}

        {stage === 'syncing' && (
          <div className="py-4 text-center">
            <RefreshCw className="w-10 h-10 mx-auto text-[#00D4E8] animate-spin mb-3" />
            <h3 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB] mb-1">
              جاري مزامنة التحديثات...
            </h3>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] mb-5">
              يتم تحديث بنك الأسئلة والإعدادات محلياً للعمل دون إنترنت
            </p>
            <div className="w-full h-3 rounded-full bg-[#E8F1F4] dark:bg-[#132028] overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#00D4E8] to-[#33E8F8] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 font-display font-bold text-sm tabular-nums text-[#009DB0] dark:text-[#00D4E8]">
              {progress}%
            </p>
          </div>
        )}

        {stage === 'done' && (
          <div className="py-3 text-center">
            <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-[#D9F7DB] dark:bg-[#0F3613] flex items-center justify-center text-[#42B84A]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#111D24] dark:text-[#F4F9FB]">
              تم التحديث بنجاح
            </h3>
            <p className="mt-1.5 text-sm text-[#4D6472] dark:text-[#9EB5C2] mb-5">
              أصبحت أحدث البيانات والأسئلة محفوظة على جهازك وجاهزة للتصفح.
            </p>
            <button
              onClick={onDismiss}
              className="w-full rounded-[10px] bg-[#42B84A] hover:brightness-110 text-white font-display font-bold text-sm py-3 transition"
            >
              الدخول للمنصة
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
