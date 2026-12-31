import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Link2,
  Lock,
  Search,
  Share2,
  X,
} from 'lucide-react';
import type { AppConfig, LibraryFileType, LibraryItem, SubjectId } from '../types';
import { ALL_SUBJECTS, decodeLink, LIBRARY_FILE_TYPE_LABELS, SUBJECT_MAP } from '../lib/constants';

interface LibraryTabProps {
  items: LibraryItem[];
  purchasedIds: string[];
  config: AppConfig;
  userPoints: number;
  onPurchaseItem: (item: LibraryItem) => void;
  initialSubject?: SubjectId | 'all';
}

function getFileIcon(type: LibraryFileType) {
  switch (type) {
    case 'image':
      return FileImage;
    case 'video':
      return FileVideo;
    case 'audio':
      return FileAudio;
    case 'xlsx':
      return FileSpreadsheet;
    case 'zip':
      return FileArchive;
    case 'link':
      return Link2;
    default:
      return FileText;
  }
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
  items,
  purchasedIds,
  config,
  userPoints,
  onPurchaseItem,
  initialSubject = 'all',
}) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubject);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [viewingItem, setViewingItem] = useState<LibraryItem | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (subjectFilter !== 'all' && item.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'all' && item.fileType !== typeFilter) return false;
      if (q && !item.title.toLowerCase().includes(q) && !(item.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, search, subjectFilter, typeFilter]);

  const handleShare = async (item: LibraryItem) => {
    const url = decodeLink(item.urlEncoded);
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, text: item.description || item.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareMsg('تم نسخ رابط الملف بنجاح');
        setTimeout(() => setShareMsg(null), 2400);
      }
    } catch {
      // Cancelled
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
            المكتبة الشاملة
          </h1>
          <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] mt-0.5">
            ملازم، ملخصات، وأسئلة وزارية لجميع مواد الثالث متوسط · رصيدك:{' '}
            <span className="font-display font-bold text-[#FFB820] tabular-nums">{userPoints}</span> نقطة
          </p>
        </div>
        {shareMsg && (
          <div className="rounded-[10px] bg-[#D9F7DB] dark:bg-[#0F3613] text-[#42B84A] px-3 py-1.5 text-xs font-display font-bold">
            {shareMsg}
          </div>
        )}
      </div>

      {/* Search & Selects */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_200px] gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#4D6472] dark:text-[#9EB5C2] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن ملزمة أو ملخص..."
            className="w-full rounded-[12px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] pr-10 pl-4 py-2.5 text-sm text-[#111D24] dark:text-[#F4F9FB] focus:outline-none focus:border-[#00D4E8]"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-[12px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] px-3 py-2.5 text-sm text-[#111D24] dark:text-[#F4F9FB]"
        >
          <option value="all">جميع المواد</option>
          {ALL_SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-[12px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] px-3 py-2.5 text-sm text-[#111D24] dark:text-[#F4F9FB]"
        >
          <option value="all">كل أنواع الملفات</option>
          {(Object.keys(LIBRARY_FILE_TYPE_LABELS) as LibraryFileType[]).map((t) => (
            <option key={t} value={t}>
              {LIBRARY_FILE_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      {/* Items Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-12 text-center text-[#4D6472] dark:text-[#9EB5C2]">
          لا توجد ملفات مطابقة لبحثك حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const subj = SUBJECT_MAP[item.subjectId];
            const Icon = getFileIcon(item.fileType);
            const unlocked = item.price === 0 || purchasedIds.includes(item.id);
            const decodedUrl = decodeLink(item.urlEncoded);

            return (
              <div
                key={item.id}
                className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${subj?.color || '#00D4E8'}22`, color: subj?.color || '#00D4E8' }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-xs font-display font-bold tabular-nums ${
                        item.price === 0 ? 'text-[#42B84A]' : 'text-[#FFB820]'
                      }`}
                    >
                      {item.price === 0 ? 'مجاني' : `${item.price} نقطة`}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB] leading-snug">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-1.5 text-xs text-[#4D6472] dark:text-[#9EB5C2] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  <p className="mt-2.5 text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                    {subj?.shortName} · {LIBRARY_FILE_TYPE_LABELS[item.fileType]} · {item.extension} ·{' '}
                    {item.sizeLabel}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#CBDCE3]/60 dark:border-[#1E323D]">
                  {unlocked ? (
                    <>
                      <button
                        onClick={() => setViewingItem(item)}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-xs py-2.5 transition"
                      >
                        <Eye className="w-4 h-4" />
                        <span>فتح</span>
                      </button>
                      {config.allowLibraryDownload && (
                        <a
                          href={decodedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="p-2.5 rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#111D24] dark:text-[#F4F9FB] hover:text-[#00D4E8] transition"
                          aria-label="تحميل الملف"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      {config.allowFileSharing && (
                        <button
                          onClick={() => handleShare(item)}
                          className="p-2.5 rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#111D24] dark:text-[#F4F9FB] hover:text-[#00D4E8] transition"
                          aria-label="مشاركة الملف"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => onPurchaseItem(item)}
                      className="w-full flex items-center justify-center gap-2 rounded-[10px] bg-[#FFB820] hover:bg-[#FFD452] text-[#111D24] font-display font-bold text-xs py-2.5 transition"
                    >
                      <Lock className="w-4 h-4" />
                      <span>فتح مقابل {item.price} نقطة</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App File Viewer */}
      {viewingItem && (
        <div className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl h-[85vh] rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#CBDCE3] dark:border-[#1E323D]">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB] truncate">
                  {viewingItem.title}
                </h3>
                <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
                  {viewingItem.extension} · {viewingItem.sizeLabel}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={decodeLink(viewingItem.urlEncoded)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-[10px] bg-[#00D4E8] text-[#111D24] text-xs font-display font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح خارجياً</span>
                </a>
                <button
                  onClick={() => setViewingItem(null)}
                  className="p-2 rounded-lg text-[#4D6472] dark:text-[#9EB5C2] hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#F4F8FA] dark:bg-[#000000] relative">
              {viewingItem.fileType === 'image' ? (
                <img
                  src={decodeLink(viewingItem.urlEncoded)}
                  alt={viewingItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-4"
                />
              ) : (
                <iframe
                  title={viewingItem.title}
                  src={decodeLink(viewingItem.urlEncoded)}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-popups"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
