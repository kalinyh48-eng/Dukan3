import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Sparkles, X, XCircle } from 'lucide-react';
import type {
  AppConfig,
  QuestionItem,
  QuestionSource,
  QuestionType,
  SubjectId,
} from '../types';
import {
  ALL_SUBJECTS,
  CHAPTERS,
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
  SUBJECT_MAP,
} from '../lib/constants';

interface QuizTabProps {
  questions: QuestionItem[];
  answeredMap: Record<string, boolean>;
  config: AppConfig;
  onAnswerQuestion: (q: QuestionItem, isCorrect: boolean) => void;
  onSubmitMarketQuestion: (
    q: Omit<QuestionItem, 'id' | 'authorId' | 'authorName' | 'status' | 'source' | 'points'>
  ) => Promise<void>;
}

export const QuizTab: React.FC<QuizTabProps> = ({
  questions,
  answeredMap,
  config,
  onAnswerQuestion,
  onSubmitMarketQuestion,
}) => {
  const [source, setSource] = useState<QuestionSource>('official');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Market Question Form
  const [newSubj, setNewSubj] = useState<SubjectId>('arabic');
  const [newChap, setNewChap] = useState<string>(CHAPTERS[0]);
  const [newType, setNewType] = useState<QuestionType>('MCQ');
  const [newPrompt, setNewPrompt] = useState('');
  const [newOpts, setNewOpts] = useState(['', '', '', '']);
  const [newCorrectIdx, setNewCorrectIdx] = useState(0);
  const [newModelAnswer, setNewModelAnswer] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitDone, setSubmitDone] = useState(false);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (q.status !== 'approved') return false;
      if (q.source !== source) return false;
      if (subjectFilter !== 'all' && q.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      return true;
    });
  }, [questions, source, subjectFilter, typeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) return;
    setSubmitting(true);
    try {
      const payload: Omit<QuestionItem, 'id' | 'authorId' | 'authorName' | 'status' | 'source' | 'points'> = {
        subjectId: newSubj,
        chapter: newChap,
        type: newType,
        prompt: newPrompt.trim(),
        explanation: newExplanation.trim() || undefined,
      };
      if (newType === 'MCQ') {
        payload.options = newOpts.map((o) => o.trim()).filter(Boolean);
        payload.correctIndex = newCorrectIdx;
      } else if (newType === 'TRUE_FALSE') {
        payload.options = ['صح', 'خطأ'];
        payload.correctIndex = newCorrectIdx > 1 ? 0 : newCorrectIdx;
      } else {
        payload.modelAnswer = newModelAnswer.trim();
      }
      await onSubmitMarketQuestion(payload);
      setSubmitDone(true);
      setNewPrompt('');
      setNewModelAnswer('');
      setNewExplanation('');
      setNewOpts(['', '', '', '']);
      setTimeout(() => {
        setSubmitDone(false);
        setShowAddModal(false);
      }, 1500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
            الأسئلة والاختبارات
          </h1>
          <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] mt-0.5">
            10 أنواع من الأسئلة العراقية · تُحتسب النقاط مرة واحدة لكل سؤال
          </p>
        </div>
        {config.allowMarketQuestions && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-sm px-4 py-2.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة سؤال للسوق</span>
          </button>
        )}
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-[12px] bg-[#E8F1F4] dark:bg-[#132028]">
          <button
            onClick={() => setSource('official')}
            className={`px-4 py-2 rounded-[10px] text-xs sm:text-sm font-display font-bold transition ${
              source === 'official'
                ? 'bg-white dark:bg-[#0C1419] text-[#009DB0] dark:text-[#00D4E8] shadow-sm'
                : 'text-[#4D6472] dark:text-[#9EB5C2]'
            }`}
          >
            أسئلة رسمية
          </button>
          <button
            onClick={() => setSource('market')}
            className={`px-4 py-2 rounded-[10px] text-xs sm:text-sm font-display font-bold transition ${
              source === 'market'
                ? 'bg-white dark:bg-[#0C1419] text-[#FFB820] shadow-sm'
                : 'text-[#4D6472] dark:text-[#9EB5C2]'
            }`}
          >
            سوق أسئلة الطلاب
          </button>
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-[12px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] px-3 py-2 text-xs sm:text-sm"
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
          className="rounded-[12px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] px-3 py-2 text-xs sm:text-sm"
        >
          <option value="all">كل الأنواع (10)</option>
          {QUESTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {QUESTION_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      {/* Questions Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-12 text-center text-[#4D6472] dark:text-[#9EB5C2]">
          {source === 'market'
            ? 'لا توجد أسئلة معتمدة في سوق الطلاب بعد — كن أول من يشارك سؤالاً!'
            : 'لا توجد أسئلة مطابقة للتصفية الحالية.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const subj = SUBJECT_MAP[q.subjectId];
            const isObjective =
              (q.type === 'MCQ' || q.type === 'TRUE_FALSE') && q.options && q.options.length > 0;
            const alreadyAnswered = q.id in answeredMap;
            const chosenIdx = selectedOpts[q.id];
            const isRevealed = revealedIds[q.id] || alreadyAnswered || chosenIdx !== undefined;

            return (
              <article
                key={q.id}
                className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4D6472] dark:text-[#9EB5C2] mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold" style={{ color: subj?.color || '#00D4E8' }}>
                      {subj?.shortName}
                    </span>
                    <span>·</span>
                    <span>{QUESTION_TYPE_LABELS[q.type]}</span>
                    <span>·</span>
                    <span>{q.chapter}</span>
                  </div>
                  <span className="font-display font-bold text-[#FFB820] tabular-nums">
                    +{q.points} نقطة
                  </span>
                </div>

                <p className="text-base font-medium text-[#111D24] dark:text-[#F4F9FB] leading-relaxed">
                  {q.prompt}
                </p>

                {isObjective ? (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options!.map((opt, oi) => {
                      const isPicked = chosenIdx === oi;
                      const isCorrect = oi === q.correctIndex;
                      let cls =
                        'bg-[#F4F8FA] dark:bg-[#132028] border-[#CBDCE3] dark:border-[#1E323D] hover:border-[#00D4E8]';
                      if (isRevealed) {
                        if (isCorrect) {
                          cls = 'bg-[#D9F7DB] dark:bg-[#0F3613] border-[#42B84A] text-[#0F3613] dark:text-[#D9F7DB]';
                        } else if (isPicked && !isCorrect) {
                          cls = 'bg-[#FFE4E4] dark:bg-[#3B1212] border-[#E85151] text-[#3B1212] dark:text-[#FFE4E4]';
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
                          className={`rounded-[12px] border px-4 py-3 text-right text-sm font-medium flex items-center justify-between gap-2 transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {isRevealed && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#42B84A]" />}
                          {isRevealed && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-[#E85151]" />}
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
                        className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs px-4 py-2.5"
                      >
                        عرض الإجابة النموذجية
                      </button>
                    ) : (
                      <div className="rounded-[12px] bg-[#E8F1F4] dark:bg-[#132028] p-4 space-y-3">
                        <p className="text-sm text-[#111D24] dark:text-[#F4F9FB] leading-relaxed">
                          <strong className="text-[#009DB0] dark:text-[#00D4E8]">الإجابة: </strong>
                          {q.modelAnswer}
                        </p>
                        {!alreadyAnswered && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => onAnswerQuestion(q, true)}
                              className="rounded-[10px] bg-[#42B84A] text-white text-xs font-display font-bold px-3.5 py-2"
                            >
                              أجبت صحيحاً (+{q.points})
                            </button>
                            <button
                              onClick={() => onAnswerQuestion(q, false)}
                              className="rounded-[10px] bg-[#E85151]/15 text-[#E85151] text-xs font-display font-bold px-3.5 py-2"
                            >
                              مراجعة لاحقاً
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {isRevealed && config.showExplanationAfterAnswer && q.explanation && (
                  <p className="mt-3 pt-3 border-t border-[#CBDCE3]/60 dark:border-[#1E323D] text-xs text-[#4D6472] dark:text-[#9EB5C2] flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#FFB820] shrink-0 mt-0.5" />
                    <span>{q.explanation}</span>
                  </p>
                )}

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#4D6472] dark:text-[#9EB5C2]">
                  <span>{config.showQuestionAuthor ? `بواسطة: ${q.authorName}` : ''}</span>
                  {alreadyAnswered && (
                    <span className="font-display font-semibold text-[#42B84A]">محسوب مسبقاً</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Market Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
                إضافة سؤال لسوق الطلاب
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
              يتم إرسال السؤال للمراجعة ويظهر للجميع فور موافقة الإدارة.
            </p>

            {submitDone ? (
              <div className="py-8 text-center text-[#42B84A] font-display font-bold">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-2" />
                تم إرسال سؤالك للمراجعة بنجاح!
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newSubj}
                    onChange={(e) => setNewSubj(e.target.value as SubjectId)}
                    className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
                  >
                    {ALL_SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newChap}
                    onChange={(e) => setNewChap(e.target.value)}
                    className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
                  >
                    {CHAPTERS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as QuestionType)}
                  className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {QUESTION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>

                <textarea
                  required
                  rows={3}
                  value={newPrompt}
                  onChange={(e) => setNewPrompt(e.target.value)}
                  placeholder="اكتب نص السؤال..."
                  className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm"
                />

                {newType === 'MCQ' ? (
                  <div className="space-y-2">
                    {newOpts.map((o, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct"
                          checked={newCorrectIdx === i}
                          onChange={() => setNewCorrectIdx(i)}
                          className="accent-[#42B84A]"
                        />
                        <input
                          type="text"
                          value={o}
                          onChange={(e) => {
                            const copy = [...newOpts];
                            copy[i] = e.target.value;
                            setNewOpts(copy);
                          }}
                          placeholder={`الخيار ${i + 1}`}
                          className="flex-1 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                ) : newType === 'TRUE_FALSE' ? (
                  <div className="flex gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={newCorrectIdx === 0}
                        onChange={() => setNewCorrectIdx(0)}
                      />
                      <span>صح</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={newCorrectIdx === 1}
                        onChange={() => setNewCorrectIdx(1)}
                      />
                      <span>خطأ</span>
                    </label>
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={newModelAnswer}
                    onChange={(e) => setNewModelAnswer(e.target.value)}
                    placeholder="اكتب الإجابة النموذجية..."
                    className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm"
                  />
                )}

                <input
                  type="text"
                  value={newExplanation}
                  onChange={(e) => setNewExplanation(e.target.value)}
                  placeholder="توضيح أو شرح مختصر (اختياري)"
                  className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-2.5 disabled:opacity-60"
                >
                  {submitting ? 'جاري الإرسال...' : 'إرسال للمراجعة'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
