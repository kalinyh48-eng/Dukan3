import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  List,
  Lock,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { AppConfig, LibraryItem, QuestionItem, QuestionType, SubjectInfo } from '../types';
import { CHAPTERS, QUESTION_TYPE_LABELS, QUESTION_TYPES } from '../lib/constants';
import { SubjectIcon } from './BrandUI';
import { ExportStudioModal } from './ExportStudioModal';

interface SubjectSectionProps {
  subject: SubjectInfo;
  questions: QuestionItem[];
  libraryItems: LibraryItem[];
  answeredMap: Record<string, boolean>;
  purchasedIds: string[];
  config: AppConfig;
  onBack: () => void;
  onAnswerQuestion: (q: QuestionItem, isCorrect: boolean) => void;
  onOpenLibraryItem: (item: LibraryItem) => void;
  onPurchaseLibraryItem: (item: LibraryItem) => void;
}

export const SubjectSection: React.FC<SubjectSectionProps> = ({
  subject,
  questions,
  libraryItems,
  answeredMap,
  purchasedIds,
  config,
  onBack,
  onAnswerQuestion,
  onOpenLibraryItem,
  onPurchaseLibraryItem,
}) => {
  const [chapter, setChapter] = useState<string>('all');
  const [qType, setQType] = useState<QuestionType | 'all'>('all');
  const [showExport, setShowExport] = useState(false);
  const [showVerticalSheet, setShowVerticalSheet] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});

  const subjectQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (subject.id === 'ministerial') {
        if (q.subjectId !== 'ministerial' && q.chapter !== 'مراجعة عامة / وزاريات') return false;
      } else if (q.subjectId !== subject.id) {
        return false;
      }
      if (chapter !== 'all' && q.chapter !== chapter) return false;
      if (qType !== 'all' && q.type !== qType) return false;
      return q.status === 'approved';
    });
  }, [questions, subject.id, chapter, qType]);

  const subjectGuides = useMemo(
    () => libraryItems.filter((l) => l.subjectId === subject.id),
    [libraryItems, subject.id]
  );

  const jumpToQuestion = (id: string) => {
    setShowVerticalSheet(false);
    const el = document.getElementById(`q-card-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Colored Subject Header */}
      <div
        className="rounded-[24px] p-5 sm:p-7 text-white relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${subject.color} 0%, #132028 115%)`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="w-11 h-11 rounded-[12px] bg-white/15 hover:bg-white/25 flex items-center justify-center backdrop-blur-sm transition shrink-0"
              aria-label="العودة"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="w-14 h-14 rounded-[16px] bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
              <SubjectIcon iconKey={subject.iconKey} className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl leading-tight">
                {subject.name}
              </h1>
              <p className="text-sm text-white/85 mt-1">
                {subject.description} · {subjectQuestions.length} سؤال · {subjectGuides.length} ملزمة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowVerticalSheet(true)}
              className="flex items-center gap-1.5 rounded-[10px] bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs sm:text-sm font-display font-bold backdrop-blur-sm transition whitespace-nowrap"
            >
              <List className="w-4 h-4" />
              <span>فهرس الأسئلة</span>
            </button>
            <button
              onClick={() => setShowExport(true)}
              className="flex items-center gap-1.5 rounded-[10px] bg-white text-[#111D24] hover:bg-[#F4F8FA] px-3.5 py-2 text-xs sm:text-sm font-display font-bold transition whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>استوديو التصدير</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setChapter('all')}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-display font-bold whitespace-nowrap shrink-0 transition ${
              chapter === 'all'
                ? 'bg-[#00D4E8] text-[#111D24]'
                : 'bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] text-[#4D6472] dark:text-[#9EB5C2]'
            }`}
          >
            كل الفصول
          </button>
          {CHAPTERS.map((c) => (
            <button
              key={c}
              onClick={() => setChapter(c)}
              className={`px-3.5 py-2 rounded-[10px] text-xs font-display font-semibold whitespace-nowrap shrink-0 transition ${
                chapter === c
                  ? 'bg-[#00D4E8] text-[#111D24]'
                  : 'bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] text-[#4D6472] dark:text-[#9EB5C2]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setQType('all')}
            className={`px-3 py-1.5 rounded-[10px] text-xs font-display font-semibold whitespace-nowrap shrink-0 transition ${
              qType === 'all'
                ? 'bg-[#132028] dark:bg-[#182A35] text-[#00D4E8] border border-[#00D4E8]/50'
                : 'bg-[#E8F1F4] dark:bg-[#132028] text-[#4D6472] dark:text-[#9EB5C2]'
            }`}
          >
            كل الأنواع
          </button>
          {QUESTION_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setQType(t)}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-display font-semibold whitespace-nowrap shrink-0 transition ${
                qType === t
                  ? 'bg-[#132028] dark:bg-[#182A35] text-[#00D4E8] border border-[#00D4E8]/50'
                  : 'bg-[#E8F1F4] dark:bg-[#132028] text-[#4D6472] dark:text-[#9EB5C2]'
              }`}
            >
              {QUESTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Library Guides */}
      {subjectGuides.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
            ملازم وملخصات {subject.shortName}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subjectGuides.map((item) => {
              const unlocked = item.price === 0 || purchasedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${subject.color}22`, color: subject.color }}
                    >
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm text-[#111D24] dark:text-[#F4F9FB] truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                        {item.extension} · {item.sizeLabel} ·{' '}
                        {item.price === 0 ? 'مجاني' : `${item.price} نقطة`}
                      </p>
                    </div>
                  </div>
                  {unlocked ? (
                    <button
                      onClick={() => onOpenLibraryItem(item)}
                      className="px-3.5 py-2 rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs flex items-center gap-1.5 shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>فتح</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => onPurchaseLibraryItem(item)}
                      className="px-3.5 py-2 rounded-[10px] bg-[#FFB820] text-[#111D24] font-display font-bold text-xs flex items-center gap-1.5 shrink-0"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{item.price} نقطة</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Questions Bank */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
            بنك الأسئلة التفاعلي
          </h2>
          <span className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
            {subjectQuestions.length} سؤال
          </span>
        </div>

        {subjectQuestions.length === 0 ? (
          <div className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-10 text-center text-[#4D6472] dark:text-[#9EB5C2]">
            لا توجد أسئلة مطابقة للتصفية الحالية.
          </div>
        ) : (
          <div className="space-y-4">
            {subjectQuestions.map((q, idx) => {
              const isObjective =
                (q.type === 'MCQ' || q.type === 'TRUE_FALSE') && q.options && q.options.length > 0;
              const alreadyAnswered = q.id in answeredMap;
              const chosenIdx = selectedOpts[q.id];
              const isRevealed = revealedIds[q.id] || alreadyAnswered || chosenIdx !== undefined;

              return (
                <article
                  key={q.id}
                  id={`q-card-${q.id}`}
                  className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4D6472] dark:text-[#9EB5C2] mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold" style={{ color: subject.color }}>
                        سؤال {idx + 1}
                      </span>
                      <span>·</span>
                      <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                      <span>·</span>
                      <span>{q.chapter}</span>
                    </div>
                    <span className="font-display font-semibold tabular-nums text-[#FFB820]">
                      +{q.points} نقطة
                    </span>
                  </div>

                  <p className="text-base sm:text-lg font-medium text-[#111D24] dark:text-[#F4F9FB] leading-relaxed">
                    {q.prompt}
                  </p>

                  {q.imageUrl && (
                    <img
                      src={q.imageUrl}
                      alt="صورة السؤال"
                      referrerPolicy="no-referrer"
                      className="mt-3 max-h-64 rounded-[14px] object-contain border border-[#CBDCE3] dark:border-[#1E323D]"
                    />
                  )}

                  {isObjective ? (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options!.map((opt, oi) => {
                        const isPicked = chosenIdx === oi;
                        const isCorrect = oi === q.correctIndex;
                        let styleCls =
                          'bg-[#F4F8FA] dark:bg-[#132028] border-[#CBDCE3] dark:border-[#1E323D] text-[#111D24] dark:text-[#F4F9FB] hover:border-[#00D4E8]';
                        if (isRevealed) {
                          if (isCorrect) {
                            styleCls =
                              'bg-[#D9F7DB] dark:bg-[#0F3613] border-[#42B84A] text-[#0F3613] dark:text-[#D9F7DB]';
                          } else if (isPicked && !isCorrect) {
                            styleCls =
                              'bg-[#FFE4E4] dark:bg-[#3B1212] border-[#E85151] text-[#3B1212] dark:text-[#FFE4E4]';
                          }
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => {
                              if (chosenIdx !== undefined) return;
                              setSelectedOpts((p) => ({ ...p, [q.id]: oi }));
                              onAnswerQuestion(q, oi === q.correctIndex);
                            }}
                            className={`rounded-[12px] border px-4 py-3 text-right text-sm font-medium flex items-center justify-between gap-2 transition ${styleCls}`}
                          >
                            <span>{opt}</span>
                            {isRevealed && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-[#42B84A] shrink-0" />
                            )}
                            {isRevealed && isPicked && !isCorrect && (
                              <XCircle className="w-4 h-4 text-[#E85151] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-4">
                      {!isRevealed ? (
                        <button
                          type="button"
                          onClick={() => setRevealedIds((p) => ({ ...p, [q.id]: true }))}
                          className="rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-xs px-4 py-2.5 transition"
                        >
                          إظهار الإجابة النموذجية
                        </button>
                      ) : (
                        <div className="rounded-[12px] bg-[#E8F1F4] dark:bg-[#132028] border border-[#CBDCE3] dark:border-[#1E323D] p-4 space-y-3">
                          <p className="text-sm text-[#111D24] dark:text-[#F4F9FB] leading-relaxed">
                            <strong className="font-display text-[#009DB0] dark:text-[#00D4E8]">
                              الإجابة النموذجية:{' '}
                            </strong>
                            {q.modelAnswer || 'راجع الكتاب المنهجي للإجابة التفصيلية.'}
                          </p>
                          {!alreadyAnswered && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() => onAnswerQuestion(q, true)}
                                className="rounded-[10px] bg-[#42B84A] text-white text-xs font-display font-bold px-3.5 py-2 flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>عرفت الإجابة (+{q.points} نقطة)</span>
                              </button>
                              <button
                                onClick={() => onAnswerQuestion(q, false)}
                                className="rounded-[10px] bg-[#E85151]/15 text-[#E85151] text-xs font-display font-bold px-3.5 py-2"
                              >
                                أحتاج مراجعتها
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {isRevealed && config.showExplanationAfterAnswer && q.explanation && (
                    <div className="mt-3 pt-3 border-t border-[#CBDCE3]/60 dark:border-[#1E323D] text-xs sm:text-sm text-[#4D6472] dark:text-[#9EB5C2] flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-[#FFB820] shrink-0 mt-0.5" />
                      <span>{q.explanation}</span>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between text-[11px] text-[#4D6472] dark:text-[#9EB5C2]">
                    <span>
                      {config.showQuestionAuthor ? `المصدر: ${q.authorName}` : ''}
                    </span>
                    {alreadyAnswered && (
                      <span className="font-display font-semibold text-[#42B84A]">
                        تمت الإجابة مسبقاً
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Vertical Quick-Jump Questions Sheet */}
      {showVerticalSheet && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[75vh] rounded-t-[24px] sm:rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#CBDCE3] dark:border-[#1E323D]">
              <h3 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
                فهرس الأسئلة السريع ({subjectQuestions.length})
              </h3>
              <button
                onClick={() => setShowVerticalSheet(false)}
                className="p-1.5 rounded-lg hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-3 space-y-2">
              {subjectQuestions.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => jumpToQuestion(q.id)}
                  className="w-full text-right rounded-[12px] p-3 bg-[#F4F8FA] dark:bg-[#132028] hover:border-[#00D4E8] border border-transparent transition flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-display font-bold" style={{ color: subject.color }}>
                      س{i + 1} · {QUESTION_TYPE_LABELS[q.type]}
                    </span>
                    <p className="text-sm text-[#111D24] dark:text-[#F4F9FB] truncate mt-0.5">
                      {q.prompt}
                    </p>
                  </div>
                  {q.id in answeredMap && (
                    <CheckCircle2 className="w-4 h-4 text-[#42B84A] shrink-0 mt-1" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showExport && (
        <ExportStudioModal
          subject={subject}
          questions={subjectQuestions}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
};
