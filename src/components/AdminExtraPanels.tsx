import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AppConfig,
  ExternalQuestionsBankMeta,
  QuestionItem,
  QuestionType,
  SubjectId,
} from '../types';
import {
  ALL_SUBJECTS,
  CHAPTERS,
  convertDirectDownloadUrl,
  QUESTION_TYPE_LABELS,
  SUBJECT_MAP,
} from '../lib/constants';
import { cacheExternalQuestions } from '../lib/offlineDb';

/** Parse JSON or CSV string into normalized QuestionItem[] */
export function parseQuestionsFromText(rawText: string, defaultSubject: SubjectId = 'arabic'): QuestionItem[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const list: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.questions)
        ? parsed.questions
        : [];
    return list
      .filter((x) => x && (x.prompt || x.question || x.q))
      .map((x, idx) => ({
        id: String(x.id || `ext_${Date.now()}_${idx}`),
        subjectId: (String(x.subjectId || x.subject || defaultSubject) as SubjectId),
        chapter: String(x.chapter || CHAPTERS[0]),
        type: (String(x.type || (Array.isArray(x.options) ? 'MCQ' : 'SHORT_ANSWER')) as QuestionType),
        source: 'official',
        status: 'approved',
        prompt: String(x.prompt || x.question || x.q || ''),
        imageUrl: x.imageUrl ? String(x.imageUrl) : undefined,
        options: Array.isArray(x.options) ? x.options.map(String) : undefined,
        correctIndex: typeof x.correctIndex === 'number' ? x.correctIndex : 0,
        modelAnswer: x.modelAnswer || x.answer ? String(x.modelAnswer || x.answer) : undefined,
        explanation: x.explanation ? String(x.explanation) : undefined,
        authorId: 'external',
        authorName: String(x.authorName || 'دكان الثالث متوسط'),
        points: Number(x.points) || 2,
        isExternal: true,
      }));
  }

  // Simple CSV fallback: prompt,subjectId,chapter,type,modelAnswer
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const startIdx = lines[0]?.toLowerCase().includes('prompt') ? 1 : 0;
  return lines.slice(startIdx).map((line, i) => {
    const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
    return {
      id: `csv_${Date.now()}_${i}`,
      subjectId: ((cols[1] || defaultSubject) as SubjectId),
      chapter: cols[2] || CHAPTERS[0],
      type: ((cols[3] || 'SHORT_ANSWER') as QuestionType),
      source: 'official' as const,
      status: 'approved' as const,
      prompt: cols[0] || '',
      modelAnswer: cols[4] || '',
      explanation: cols[5] || undefined,
      authorId: 'external',
      authorName: 'دكان الثالث متوسط',
      points: Number(cols[6]) || 2,
      isExternal: true,
    };
  }).filter((q) => q.prompt.length > 0);
}

export const ExternalBankModal: React.FC<{
  current: ExternalQuestionsBankMeta | null;
  onClose: () => void;
  onSaveMeta: (meta: ExternalQuestionsBankMeta, notifyStudents: boolean) => Promise<void>;
}> = ({ current, onClose, onSaveMeta }) => {
  const [enabled, setEnabled] = useState(current?.enabled ?? true);
  const [label, setLabel] = useState(current?.label || 'بنك الأسئلة الرئيسي');
  const [rawUrl, setRawUrl] = useState(current?.url || '');
  const [notify, setNotify] = useState(true);
  const [progress, setProgress] = useState(0);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    totalCount: number;
    subjectCounts: Record<string, number>;
    questions: QuestionItem[];
    directUrl: string;
  } | null>(null);

  const handleInspect = async () => {
    if (!rawUrl.trim()) return;
    setError(null);
    setChecking(true);
    setProgress(15);
    try {
      const directUrl = convertDirectDownloadUrl(rawUrl);
      setProgress(35);
      const res = await fetch('/api/external-bank/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: directUrl }),
      });
      setProgress(70);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تحميل الرابط');
      const questions = parseQuestionsFromText(data.text || '');
      const subjectCounts: Record<string, number> = {};
      for (const q of questions) {
        subjectCounts[q.subjectId] = (subjectCounts[q.subjectId] || 0) + 1;
      }
      setPreview({
        totalCount: questions.length,
        subjectCounts,
        questions,
        directUrl: data.directUrl || directUrl,
      });
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر فحص الرابط');
      setProgress(0);
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const directUrl = preview?.directUrl || convertDirectDownloadUrl(rawUrl);
      if (preview && preview.questions.length > 0) {
        await cacheExternalQuestions(preview.questions);
      }
      const nextMeta: ExternalQuestionsBankMeta = {
        enabled,
        label: label.trim() || 'بنك الأسئلة الرئيسي',
        url: directUrl,
        version: (current?.version || 0) + 1,
        totalCount: preview?.totalCount ?? current?.totalCount ?? 0,
        subjectCounts: preview?.subjectCounts ?? current?.subjectCounts ?? {},
        updatedAt: new Date().toISOString(),
      };
      await onSaveMeta(nextMeta, notify);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[115] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#00D4E8]" />
            <h3 className="font-display font-bold text-lg">ربط بنك الأسئلة الخارجي (JSON)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#E8F1F4] dark:hover:bg-[#132028]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
          ميزة صفر قراءات من قاعدة البيانات: يتم تخزين رابط الملف ورقم الإصدار في مستند واحد فقط داخل Firestore، ويُحمَّل محلياً لدى الطلاب عبر Google Drive أو GitHub Raw أو Dropbox أو أي رابط HTTPS مباشر.
        </p>

        <label className="flex items-center justify-between text-sm font-display font-semibold cursor-pointer">
          <span>تفعيل بنك الأسئلة الخارجي</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#00D4E8]"
          />
        </label>

        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="اسم البنك (مثال: بنك الوزاريات 2026)"
          className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm"
        />

        <input
          type="url"
          dir="ltr"
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          placeholder="https://drive.google.com/file/d/... أو https://raw.githubusercontent.com/..."
          className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm text-left"
        />

        <button
          type="button"
          disabled={checking || !rawUrl.trim()}
          onClick={handleInspect}
          className="w-full flex items-center justify-center gap-2 rounded-[10px] bg-[#132028] dark:bg-[#182A35] border border-[#00D4E8]/50 text-[#00D4E8] font-display font-bold text-sm py-2.5 disabled:opacity-60"
        >
          {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>فحص الرابط وحساب الأسئلة</span>
        </button>

        {progress > 0 && (
          <div className="space-y-1">
            <div className="h-2.5 rounded-full bg-[#E8F1F4] dark:bg-[#132028] overflow-hidden">
              <div className="h-full bg-[#00D4E8] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs tabular-nums text-left text-[#009DB0] dark:text-[#00D4E8]">{progress}%</p>
          </div>
        )}

        {error && (
          <div className="rounded-[10px] bg-[#FFE4E4] dark:bg-[#3B1212] text-[#E85151] px-3 py-2 text-xs">
            {error}
          </div>
        )}

        {preview && (
          <div className="rounded-[14px] bg-[#E8F1F4] dark:bg-[#132028] p-4 space-y-2">
            <p className="font-display font-bold text-sm text-[#42B84A]">
              تم العثور على {preview.totalCount} سؤال جاهز للمزامنة!
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-xs text-[#4D6472] dark:text-[#9EB5C2]">
              {Object.entries(preview.subjectCounts).map(([sid, cnt]) => (
                <div key={sid} className="flex justify-between">
                  <span>{SUBJECT_MAP[sid]?.shortName || sid}</span>
                  <span className="font-bold tabular-nums">{cnt}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-xs font-display font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
            className="w-4 h-4 accent-[#00D4E8]"
          />
          <span>إرسال إشعار للطلاب بتحديث بنك الأسئلة</span>
        </label>

        <button
          type="button"
          disabled={saving || !rawUrl.trim()}
          onClick={handleSave}
          className="w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-3 disabled:opacity-60"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ ونشر (كتابة واحدة)'}
        </button>
      </div>
    </div>
  );
};

export const Advanced36SettingsPanel: React.FC<{
  config: AppConfig;
  onSaveConfig: (next: AppConfig) => Promise<void>;
  onBulkGrantPoints: (pts: number) => Promise<void>;
  onUnifyQuestionPoints: (pts: number) => Promise<void>;
}> = ({ config, onSaveConfig, onBulkGrantPoints, onUnifyQuestionPoints }) => {
  const [draft, setDraft] = useState<AppConfig>(config);
  const [bulkPts, setBulkPts] = useState(10);
  const [unifyPts, setUnifyPts] = useState(2);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (key: keyof AppConfig) => {
    setDraft((p) => ({ ...p, [key]: !p[key] }));
  };

  const uiToggles: Array<{ key: keyof AppConfig; label: string }> = [
    { key: 'showHeroBanner', label: 'بانر الترحيب العلوي' },
    { key: 'showSubjectsGrid', label: 'شبكة المواد الثمانية' },
    { key: 'showLiveBoard', label: 'السبورة الحية' },
    { key: 'showAdBoard', label: 'السبورة الإعلانية' },
    { key: 'showMysteryBox', label: 'صندوق الدكان اليومي' },
    { key: 'showLeaderboard', label: 'قسم المتميزون' },
    { key: 'showMinisterialSection', label: 'قسم الوزاريات والامتحانات' },
    { key: 'showLibraryTab', label: 'تبويب المكتبة' },
    { key: 'showQuizTab', label: 'تبويب الأسئلة والاختبارات' },
    { key: 'showChallengeTab', label: 'تبويب التحدي المباشر' },
    { key: 'showStoreTab', label: 'تبويب المتجر' },
    { key: 'showRatingCard', label: 'بطاقة التقييم بالنجوم' },
    { key: 'showShareButton', label: 'زر مشاركة التطبيق' },
    { key: 'showStreakBadge', label: 'شارة السلسلة (Streak)' },
    { key: 'showPointsBadge', label: 'شارة رصيد النقاط' },
  ];

  const permToggles: Array<{ key: keyof AppConfig; label: string }> = [
    { key: 'allowMarketQuestions', label: 'السماح بإضافة أسئلة لسوق الطلاب' },
    { key: 'allowLibraryDownload', label: 'السماح بتحميل ملفات المكتبة' },
    { key: 'allowFileSharing', label: 'السماح بمشاركة الملفات' },
    { key: 'allowUsernameRequests', label: 'السماح بطلبات تغيير اليوزر' },
    { key: 'allowDisplayNameRequests', label: 'السماح بطلبات تغيير الاسم الظاهر' },
    { key: 'showExplanationAfterAnswer', label: 'إظهار الشرح بعد الإجابة' },
    { key: 'showQuestionAuthor', label: 'إظهار اسم ناشر السؤال' },
  ];

  const saveAll = async () => {
    setSaving(true);
    try {
      await onSaveConfig(draft);
      setStatusMsg('تم حفظ جميع الإعدادات الـ 36 بنجاح');
      setTimeout(() => setStatusMsg(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Group 1: 15 UI toggles */}
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
        <h3 className="font-display font-bold text-base">1. التحكم بالواجهة والأقسام (15 مفتاح)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {uiToggles.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between rounded-[10px] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-xs font-display font-semibold cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(draft[item.key])}
                onChange={() => toggle(item.key)}
                className="w-4 h-4 accent-[#00D4E8]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Group 2: 7 permission toggles */}
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
        <h3 className="font-display font-bold text-base">2. الصلاحيات وسلوك الأسئلة والملفات (7 مفاتيح)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {permToggles.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between rounded-[10px] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-xs font-display font-semibold cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(draft[item.key])}
                onChange={() => toggle(item.key)}
                className="w-4 h-4 accent-[#00D4E8]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Group 3: 6 economy controls */}
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
        <h3 className="font-display font-bold text-base">3. اقتصاد النقاط وصندوق الهدية (6 تحكمات)</h3>
        <label className="flex items-center justify-between rounded-[10px] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-xs font-display font-semibold cursor-pointer">
          <span>السماح بربح يوزر هدية حصري من الصندوق</span>
          <input
            type="checkbox"
            checked={draft.allowGiftUsername}
            onChange={() => toggle('allowGiftUsername')}
            className="w-4 h-4 accent-[#FFB820]"
          />
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { k: 'mysteryBoxMinPoints', l: 'أدنى نقاط الصندوق' },
            { k: 'mysteryBoxMaxPoints', l: 'أعلى نقاط الصندوق' },
            { k: 'mysteryBoxCooldownHours', l: 'انتظار الصندوق (ساعة)' },
            { k: 'defaultOfficialPoints', l: 'نقاط السؤال الرسمي' },
            { k: 'defaultMarketPoints', l: 'نقاط سؤال السوق' },
          ].map((f) => (
            <label key={f.k} className="text-xs space-y-1">
              <span className="block font-display font-semibold text-[#4D6472] dark:text-[#9EB5C2]">{f.l}</span>
              <input
                type="number"
                value={Number(draft[f.k as keyof AppConfig])}
                onChange={(e) => setDraft((p) => ({ ...p, [f.k]: Number(e.target.value) }))}
                className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Group 4: Bulk point actions */}
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
        <h3 className="font-display font-bold text-base">4. إجراءات جماعية على النقاط</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={bulkPts}
              onChange={(e) => setBulkPts(Number(e.target.value))}
              className="w-24 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums"
            />
            <button
              type="button"
              onClick={async () => {
                await onBulkGrantPoints(bulkPts);
                setStatusMsg(`تم منح ${bulkPts} نقطة مكافأة لجميع الطلاب`);
              }}
              className="flex-1 rounded-[10px] bg-[#FFB820] text-[#111D24] font-display font-bold text-xs py-2.5 px-3"
            >
              منح مكافأة لجميع المستخدمين
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={unifyPts}
              onChange={(e) => setUnifyPts(Number(e.target.value))}
              className="w-24 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums"
            />
            <button
              type="button"
              onClick={async () => {
                await onUnifyQuestionPoints(unifyPts);
                setStatusMsg(`تم توحيد نقاط الأسئلة على ${unifyPts}`);
              }}
              className="flex-1 rounded-[10px] bg-[#132028] dark:bg-[#182A35] text-[#00D4E8] border border-[#00D4E8]/40 font-display font-bold text-xs py-2.5 px-3"
            >
              توحيد نقاط كل الأسئلة
            </button>
          </div>
        </div>
      </div>

      {/* Group 5: Maintenance & Safety */}
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#E85151]/40 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#E85151]">
          <ShieldAlert className="w-5 h-5" />
          <h3 className="font-display font-bold text-base">5. وضع الصيانة والأمان (يُستثنى الأدمن)</h3>
        </div>
        <label className="flex items-center justify-between text-sm font-display font-semibold cursor-pointer">
          <span>تفعيل شاشة وضع الصيانة للطلاب</span>
          <input
            type="checkbox"
            checked={draft.maintenanceMode}
            onChange={() => toggle('maintenanceMode')}
            className="w-4 h-4 accent-[#E85151]"
          />
        </label>
        <input
          type="text"
          value={draft.maintenanceMessage}
          onChange={(e) => setDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))}
          placeholder="رسالة وضع الصيانة"
          className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={saveAll}
          className="rounded-[12px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm px-6 py-3 disabled:opacity-60"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات (36)'}
        </button>
        {statusMsg && (
          <span className="text-xs font-display font-bold text-[#42B84A]">{statusMsg}</span>
        )}
      </div>
    </div>
  );
};

export const WordAIVaultPanel: React.FC<{
  onPublishQuestions: (items: QuestionItem[]) => Promise<void>;
}> = ({ onPublishQuestions }) => {
  const [subjectId, setSubjectId] = useState<SubjectId>('biology');
  const [chapter, setChapter] = useState<string>(CHAPTERS[0]);
  const [dailyBatch, setDailyBatch] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<QuestionItem[]>([]);
  const [chaptersFound, setChaptersFound] = useState<string[]>([]);
  const [publishedMsg, setPublishedMsg] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setBusy(true);
    setPublishedMsg(null);
    const collected: QuestionItem[] = [];
    const foundCh: string[] = [];

    try {
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Data = btoa(binary);

        const res = await fetch('/api/word-ai/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            base64Data,
            subjectId,
            chapter,
            maxQuestions: dailyBatch,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `فشل تحليل ${file.name}`);
        if (Array.isArray(data.chaptersFound)) foundCh.push(...data.chaptersFound);
        if (Array.isArray(data.questions)) {
          data.questions.forEach((q: Partial<QuestionItem>, idx: number) => {
            collected.push({
              id: `ai_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
              subjectId,
              chapter: q.chapter || chapter,
              type: (q.type as QuestionType) || 'SHORT_ANSWER',
              source: 'official',
              status: 'approved',
              prompt: String(q.prompt || ''),
              options: q.options,
              correctIndex: q.correctIndex,
              modelAnswer: q.modelAnswer,
              explanation: q.explanation,
              authorId: 'admin_ai',
              authorName: 'دكان الثالث متوسط',
              points: 2,
              createdAt: new Date().toISOString(),
            });
          });
        }
      }
      setChaptersFound(Array.from(new Set(foundCh)));
      setExtracted(collected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل استخراج الأسئلة');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishAll = async () => {
    if (extracted.length === 0) return;
    setBusy(true);
    try {
      await onPublishQuestions(extracted);
      setPublishedMsg(`تم نشر ${extracted.length} سؤال كلامي مستخرج بالذكاء الاصطناعي بنجاح`);
      setExtracted([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-[#FFB820]" />
          <h3 className="font-display font-bold text-lg">
            ملفات وورد بالذكاء الاصطناعي (Word AI Vault)
          </h3>
        </div>
        <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
          ارفع ملف أو عدة ملفات Word (.docx) من المنهج العراقي لاستخراج أسئلة كلامية/نظرية فقط بدون معادلات رياضية معقدة أو رسومات، مع تقسيم الفصول وجدولة النشر اليومي.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value as SubjectId)}
            className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
          >
            {ALL_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
          >
            {CHAPTERS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="flex items-center justify-between gap-2 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-xs">
            <span>دفعة يومية:</span>
            <input
              type="number"
              min={3}
              max={25}
              value={dailyBatch}
              onChange={(e) => setDailyBatch(Number(e.target.value))}
              className="w-16 bg-transparent font-bold text-left tabular-nums"
            />
          </label>
        </div>

        <label className="flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[#00D4E8]/50 bg-[#D6F7FB]/20 dark:bg-[#043038]/35 p-8 cursor-pointer hover:border-[#00D4E8] transition">
          {busy ? (
            <Loader2 className="w-8 h-8 text-[#00D4E8] animate-spin mb-2" />
          ) : (
            <FileUp className="w-8 h-8 text-[#00D4E8] mb-2" />
          )}
          <span className="font-display font-bold text-sm">
            {busy ? 'جاري قراءة الملفات وتحليلها بالذكاء الاصطناعي...' : 'اختر ملفات Word (.docx)'}
          </span>
          <span className="text-xs text-[#4D6472] dark:text-[#9EB5C2] mt-1">
            يمكن اختيار عدة ملفات دفعة واحدة
          </span>
          <input
            type="file"
            accept=".docx"
            multiple
            disabled={busy}
            onChange={handleFiles}
            className="hidden"
          />
        </label>

        {error && (
          <div className="rounded-[10px] bg-[#FFE4E4] dark:bg-[#3B1212] text-[#E85151] px-4 py-2.5 text-xs">
            {error}
          </div>
        )}
        {publishedMsg && (
          <div className="rounded-[10px] bg-[#D9F7DB] dark:bg-[#0F3613] text-[#42B84A] px-4 py-2.5 text-xs font-display font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{publishedMsg}</span>
          </div>
        )}
      </div>

      {chaptersFound.length > 0 && (
        <div className="rounded-[14px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 text-xs">
          <p className="font-display font-bold mb-1">الفصول المكتشفة تلقائياً:</p>
          <p className="text-[#4D6472] dark:text-[#9EB5C2]">{chaptersFound.join(' · ')}</p>
        </div>
      )}

      {extracted.length > 0 && (
        <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display font-bold text-base">
              الأسئلة المستخرجة ({extracted.length})
            </h4>
            <button
              onClick={handlePublishAll}
              disabled={busy}
              className="rounded-[10px] bg-[#42B84A] text-white font-display font-bold text-xs px-4 py-2.5"
            >
              اعتماد ونشر الكل
            </button>
          </div>
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {extracted.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-[12px] bg-[#F4F8FA] dark:bg-[#132028] p-3.5 text-sm space-y-1"
              >
                <div className="flex items-center justify-between text-xs text-[#009DB0] dark:text-[#00D4E8]">
                  <span>س{idx + 1} · {QUESTION_TYPE_LABELS[q.type]} · {q.chapter}</span>
                  <button
                    type="button"
                    onClick={() => setExtracted((list) => list.filter((i) => i.id !== q.id))}
                    className="text-[#E85151]"
                  >
                    حذف
                  </button>
                </div>
                <p className="font-medium">{q.prompt}</p>
                {q.modelAnswer && (
                  <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">الجواب: {q.modelAnswer}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
