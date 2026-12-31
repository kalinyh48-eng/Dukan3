import React, { useMemo, useRef, useState } from 'react';
import { Download, FileImage, FileText, Loader2, X } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { ExportCardStyle, ExportThemeId, QuestionItem, SubjectInfo } from '../types';
import { CHAPTERS, EXPORT_THEMES, QUESTION_TYPE_LABELS } from '../lib/constants';

interface ExportStudioModalProps {
  subject: SubjectInfo;
  questions: QuestionItem[];
  onClose: () => void;
}

export const ExportStudioModal: React.FC<ExportStudioModalProps> = ({
  subject,
  questions,
  onClose,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [themeId, setThemeId] = useState<ExportThemeId>('dukan-cyan');
  const [cardStyle, setCardStyle] = useState<ExportCardStyle>('card');
  const [includeAnswers, setIncludeAnswers] = useState(true);
  const [customBg, setCustomBg] = useState(EXPORT_THEMES['dukan-cyan'].bg);
  const [customQColor, setCustomQColor] = useState(EXPORT_THEMES['dukan-cyan'].questionColor);
  const [customAColor, setCustomAColor] = useState(EXPORT_THEMES['dukan-cyan'].answerColor);
  const [customAccent, setCustomAccent] = useState(EXPORT_THEMES['dukan-cyan'].accentColor);
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const applyTheme = (id: ExportThemeId) => {
    setThemeId(id);
    const t = EXPORT_THEMES[id];
    setCustomBg(t.bg);
    setCustomQColor(t.questionColor);
    setCustomAColor(t.answerColor);
    setCustomAccent(t.accentColor);
  };

  const filtered = useMemo(() => {
    const base =
      selectedChapter === 'all'
        ? questions
        : questions.filter((q) => q.chapter === selectedChapter);
    return base.slice(0, 24);
  }, [questions, selectedChapter]);

  const theme = EXPORT_THEMES[themeId];

  const handleExportPng = async () => {
    if (!sheetRef.current) return;
    setExporting('png');
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        backgroundColor: customBg,
        useCORS: true,
      });
      const link = document.createElement('a');
      link.download = `dukan-${subject.id}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    if (!sheetRef.current) return;
    setExporting('pdf');
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        backgroundColor: customBg,
        useCORS: true,
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'pt',
        format: 'a4',
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW;
      const imgH = (canvas.height * imgW) / canvas.width;

      let heightLeft = imgH;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, imgW, imgH);
      heightLeft -= pageH;

      while (heightLeft > 10) {
        position -= pageH;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgW, imgH);
        heightLeft -= pageH;
      }

      pdf.save(`dukan-${subject.id}-${Date.now()}.pdf`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[92vh] rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#CBDCE3] dark:border-[#1E323D]">
          <div>
            <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
              استوديو التصدير — {subject.name}
            </h2>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
              صدّر أسئلة المادة كصور عالية الدقة أو ملف PDF جاهز للطباعة ({filtered.length} سؤال)
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-[#4D6472] dark:text-[#9EB5C2] hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-0">
          {/* Controls */}
          <div className="p-5 border-b lg:border-b-0 lg:border-l border-[#CBDCE3] dark:border-[#1E323D] space-y-5 bg-[#F4F8FA] dark:bg-[#080F13]">
            <div>
              <label className="block text-xs font-display font-bold text-[#111D24] dark:text-[#F4F9FB] mb-1.5">
                الفصل الدراسي
              </label>
              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-white dark:bg-[#0C1419] px-3 py-2 text-sm"
              >
                <option value="all">جميع الفصول</option>
                {CHAPTERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-display font-bold text-[#111D24] dark:text-[#F4F9FB] mb-2">
                الثيم الجاهز
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(EXPORT_THEMES) as ExportThemeId[]).map((id) => {
                  const t = EXPORT_THEMES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyTheme(id)}
                      className={`rounded-[10px] border px-2.5 py-2 text-xs font-display font-semibold flex items-center gap-2 transition ${
                        themeId === id
                          ? 'border-[#00D4E8] ring-2 ring-[#00D4E8]/30 bg-white dark:bg-[#132028]'
                          : 'border-[#CBDCE3] dark:border-[#1E323D] bg-white/70 dark:bg-[#0C1419]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: t.bg }}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-display font-bold text-[#111D24] dark:text-[#F4F9FB] mb-2">
                أسلوب البطاقة
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-[#E8F1F4] dark:bg-[#132028] p-1 rounded-[10px]">
                {(['card', 'divider', 'minimal'] as ExportCardStyle[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCardStyle(s)}
                    className={`py-1.5 rounded-[8px] text-xs font-display font-semibold transition ${
                      cardStyle === s
                        ? 'bg-white dark:bg-[#0C1419] text-[#009DB0] dark:text-[#00D4E8] shadow-sm'
                        : 'text-[#4D6472] dark:text-[#9EB5C2]'
                    }`}
                  >
                    {s === 'card' ? 'بطاقة' : s === 'divider' ? 'فواصل' : 'بسيط'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-[#4D6472] dark:text-[#9EB5C2] space-y-1">
                <span className="block font-display font-semibold">الخلفية</span>
                <input
                  type="color"
                  value={customBg}
                  onChange={(e) => setCustomBg(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-[#CBDCE3] dark:border-[#1E323D]"
                />
              </label>
              <label className="text-xs text-[#4D6472] dark:text-[#9EB5C2] space-y-1">
                <span className="block font-display font-semibold">اللون المميز</span>
                <input
                  type="color"
                  value={customAccent}
                  onChange={(e) => setCustomAccent(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-[#CBDCE3] dark:border-[#1E323D]"
                />
              </label>
              <label className="text-xs text-[#4D6472] dark:text-[#9EB5C2] space-y-1">
                <span className="block font-display font-semibold">نص السؤال</span>
                <input
                  type="color"
                  value={customQColor}
                  onChange={(e) => setCustomQColor(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-[#CBDCE3] dark:border-[#1E323D]"
                />
              </label>
              <label className="text-xs text-[#4D6472] dark:text-[#9EB5C2] space-y-1">
                <span className="block font-display font-semibold">نص الجواب</span>
                <input
                  type="color"
                  value={customAColor}
                  onChange={(e) => setCustomAColor(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-[#CBDCE3] dark:border-[#1E323D]"
                />
              </label>
            </div>

            <label className="flex items-center justify-between text-sm font-display font-semibold text-[#111D24] dark:text-[#F4F9FB] cursor-pointer">
              <span>إظهار الأجوبة النموذجية</span>
              <input
                type="checkbox"
                checked={includeAnswers}
                onChange={(e) => setIncludeAnswers(e.target.checked)}
                className="w-4 h-4 accent-[#00D4E8]"
              />
            </label>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={!!exporting || filtered.length === 0}
                onClick={handleExportPdf}
                className="w-full flex items-center justify-center gap-2 rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-sm py-2.5 transition disabled:opacity-60"
              >
                {exporting === 'pdf' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>تصدير ملف PDF</span>
              </button>
              <button
                type="button"
                disabled={!!exporting || filtered.length === 0}
                onClick={handleExportPng}
                className="w-full flex items-center justify-center gap-2 rounded-[10px] border border-[#00D4E8] text-[#009DB0] dark:text-[#00D4E8] font-display font-bold text-sm py-2.5 transition hover:bg-[#D6F7FB] dark:hover:bg-[#043038] disabled:opacity-60"
              >
                {exporting === 'png' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileImage className="w-4 h-4" />
                )}
                <span>حفظ كصورة PNG</span>
              </button>
            </div>
          </div>

          {/* Live Sheet Preview */}
          <div className="p-4 sm:p-6 overflow-auto bg-[#E8F1F4] dark:bg-[#04090C]">
            {filtered.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-[#4D6472] dark:text-[#9EB5C2]">
                <Download className="w-10 h-10 mb-2 opacity-40" />
                <p className="text-sm font-display font-semibold">لا توجد أسئلة مطابقة لهذا الفصل</p>
              </div>
            ) : (
              <div
                ref={sheetRef}
                dir="rtl"
                style={{
                  backgroundColor: customBg,
                  color: customQColor,
                  fontFamily: 'Tajawal, Cairo, sans-serif',
                }}
                className="mx-auto max-w-[760px] rounded-[20px] p-6 sm:p-8 shadow-lg"
              >
                <div
                  className="flex items-center justify-between pb-4 mb-6 border-b-2"
                  style={{ borderColor: customAccent }}
                >
                  <div>
                    <h3
                      className="text-2xl font-bold"
                      style={{ fontFamily: 'Cairo, sans-serif', color: customQColor }}
                    >
                      {subject.name}
                    </h3>
                    <p className="text-sm mt-0.5" style={{ color: customAColor }}>
                      {selectedChapter === 'all' ? 'مختارات شاملة من الفصول' : selectedChapter} · دكان الثالث متوسط
                    </p>
                  </div>
                  <div
                    className="px-3 py-1 rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: customAccent,
                      color: '#111D24',
                      fontFamily: 'Cairo, sans-serif',
                    }}
                  >
                    {filtered.length} سؤال
                  </div>
                </div>

                <div className={cardStyle === 'card' ? 'space-y-4' : 'space-y-3'}>
                  {filtered.map((q, idx) => (
                    <div
                      key={q.id}
                      style={
                        cardStyle === 'card'
                          ? {
                              backgroundColor: theme.cardBg,
                              border: `1px solid ${theme.borderColor}`,
                              borderRadius: 14,
                              padding: 16,
                            }
                          : cardStyle === 'divider'
                            ? {
                                borderBottom: `1px solid ${theme.borderColor}`,
                                paddingBottom: 12,
                              }
                            : { paddingBottom: 6 }
                      }
                    >
                      <div className="flex items-center gap-2 text-xs mb-1" style={{ color: customAccent }}>
                        <span className="font-bold">س{idx + 1}</span>
                        <span>·</span>
                        <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                        <span>·</span>
                        <span>{q.chapter}</span>
                      </div>
                      <p
                        className="text-base font-bold leading-relaxed"
                        style={{ color: customQColor }}
                      >
                        {q.prompt}
                      </p>
                      {q.options && q.options.length > 0 && (
                        <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm">
                          {q.options.map((opt, oi) => {
                            const isCorrect = includeAnswers && oi === q.correctIndex;
                            return (
                              <li
                                key={oi}
                                style={{
                                  color: isCorrect ? customAccent : customAColor,
                                  fontWeight: isCorrect ? 700 : 400,
                                }}
                              >
                                {oi + 1}) {opt} {isCorrect ? '✓' : ''}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {includeAnswers && q.modelAnswer && (
                        <p
                          className="mt-2 text-sm leading-relaxed pt-2 border-t border-dashed"
                          style={{ color: customAColor, borderColor: theme.borderColor }}
                        >
                          <strong>الجواب:</strong> {q.modelAnswer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
