import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  Check,
  Database,
  Plus,
  Send,
  Shield,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdAspectRatio,
  AdBoardItem,
  AdItemType,
  AppConfig,
  AppRating,
  DisplayNameRequest,
  ExternalQuestionsBankMeta,
  LibraryFileType,
  LibraryItem,
  LiveBoardItem,
  QuestionItem,
  QuestionType,
  StoreUsername,
  SubjectId,
  UpdateInfo,
  UserProfile,
  UsernameRequest,
} from '../types';
import {
  ALL_SUBJECTS,
  CHAPTERS,
  encodeLink,
  formatArabicDuration,
  LIBRARY_FILE_TYPE_LABELS,
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
  SUBJECT_MAP,
} from '../lib/constants';
import {
  Advanced36SettingsPanel,
  ExternalBankModal,
  parseQuestionsFromText,
  WordAIVaultPanel,
} from './AdminExtraPanels';

type AdminSection =
  | 'overview'
  | 'approvals'
  | 'library'
  | 'store'
  | 'users'
  | 'customize'
  | 'live_board'
  | 'ad_board'
  | 'reports'
  | 'updates'
  | 'advanced'
  | 'word_ai';

const ADMIN_TABS: Array<{ id: AdminSection; label: string }> = [
  { id: 'overview', label: 'الكل' },
  { id: 'approvals', label: 'الموافقات' },
  { id: 'library', label: 'المكتبة' },
  { id: 'store', label: 'المتجر' },
  { id: 'users', label: 'المستخدمون' },
  { id: 'customize', label: 'التخصيص' },
  { id: 'live_board', label: 'السبورة الحية' },
  { id: 'ad_board', label: 'السبورة الإعلانية' },
  { id: 'reports', label: 'التقارير' },
  { id: 'updates', label: 'التحديثات' },
  { id: 'advanced', label: 'تحكم متقدم' },
  { id: 'word_ai', label: 'ملفات وورد AI' },
];

interface AdminDashboardProps {
  config: AppConfig;
  externalBankMeta: ExternalQuestionsBankMeta | null;
  allUsers: UserProfile[];
  questions: QuestionItem[];
  libraryItems: LibraryItem[];
  storeUsernames: StoreUsername[];
  usernameRequests: UsernameRequest[];
  nameRequests: DisplayNameRequest[];
  liveBoard: LiveBoardItem[];
  adBoard: AdBoardItem[];
  ratings: AppRating[];
  updateInfo: UpdateInfo | null;
  onBack: () => void;
  onSaveConfig: (next: AppConfig) => Promise<void>;
  onSaveExternalBank: (meta: ExternalQuestionsBankMeta, notify: boolean) => Promise<void>;
  onPublishQuestions: (items: QuestionItem[]) => Promise<void>;
  onModerateQuestion: (qId: string, status: 'approved' | 'rejected') => Promise<void>;
  onModerateUsernameReq: (req: UsernameRequest, approved: boolean, note?: string) => Promise<void>;
  onModerateNameReq: (req: DisplayNameRequest, approved: boolean, note?: string) => Promise<void>;
  onBroadcastNotif: (title: string, body: string, targetUsername?: string) => Promise<void>;
  onSaveLibraryItem: (item: LibraryItem) => Promise<void>;
  onDeleteLibraryItem: (id: string) => Promise<void>;
  onSaveStoreUsername: (item: StoreUsername) => Promise<void>;
  onDeleteStoreUsername: (id: string) => Promise<void>;
  onUpdateUserAdmin: (uid: string, patch: Partial<UserProfile>) => Promise<void>;
  onBulkGrantPoints: (pts: number) => Promise<void>;
  onUnifyQuestionPoints: (pts: number) => Promise<void>;
  onSaveLiveBoardItem: (item: LiveBoardItem) => Promise<void>;
  onDeleteLiveBoardItem: (id: string) => Promise<void>;
  onSaveAdBoardItem: (item: AdBoardItem) => Promise<void>;
  onDeleteAdBoardItem: (id: string) => Promise<void>;
  onPublishUpdate: (info: UpdateInfo) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [showExtBank, setShowExtBank] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Overview states
  const [qPrompt, setQPrompt] = useState('');
  const [qSubj, setQSubj] = useState<SubjectId>('arabic');
  const [qChap, setQChap] = useState<string>(CHAPTERS[0]);
  const [qType, setQType] = useState<QuestionType>('MCQ');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qAnswer, setQAnswer] = useState('');
  const [qPts, setQPts] = useState(2);

  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifTarget, setNotifTarget] = useState('');

  const [bulkJson, setBulkJson] = useState('');
  const [bulkPreview, setBulkPreview] = useState<QuestionItem[]>([]);

  // Library form
  const [libTitle, setLibTitle] = useState('');
  const [libSubj, setLibSubj] = useState<SubjectId>('physics');
  const [libType, setLibType] = useState<LibraryFileType>('malzama');
  const [libExt, setLibExt] = useState('PDF');
  const [libSize, setLibSize] = useState('3.2 MB');
  const [libPrice, setLibPrice] = useState(0);
  const [libUrl, setLibUrl] = useState('');

  // Store username form
  const [stHandle, setStHandle] = useState('');
  const [stPrice, setStPrice] = useState(150);
  const [stRarity, setStRarity] = useState<StoreUsername['rarity']>('rare');

  // Users search & filter
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'banned' | 'top'>('all');

  // Customize form
  const [custDraft, setCustDraft] = useState<AppConfig>(props.config);

  // Live board form
  const [lbTitle, setLbTitle] = useState('');
  const [lbBody, setLbBody] = useState('');
  const [lbKind, setLbKind] = useState<'announcement' | 'question'>('announcement');

  // Ad board form
  const [adTitle, setAdTitle] = useState('');
  const [adContent, setAdContent] = useState('');
  const [adType, setAdType] = useState<AdItemType>('text');
  const [adMedia, setAdMedia] = useState('');
  const [adLink, setAdLink] = useState('');
  const [adRatio, setAdRatio] = useState<AdAspectRatio>('16:9');

  // Updates form
  const [updVer, setUpdVer] = useState('1.1.0');
  const [updTitle, setUpdTitle] = useState('تحديث جديد متاح');
  const [updNotes, setUpdNotes] = useState('');
  const [updMode, setUpdMode] = useState<'internal' | 'external'>('internal');
  const [updUrl, setUpdUrl] = useState('');

  const pendingQuestions = props.questions.filter((q) => q.status === 'pending');
  const pendingUserReqs = props.usernameRequests.filter((r) => r.status === 'pending');
  const pendingNameReqs = props.nameRequests.filter((r) => r.status === 'pending');

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    let list = props.allUsers.filter((u) => {
      if (userFilter === 'banned' && !u.isBanned) return false;
      if (userFilter === 'active' && u.isBanned) return false;
      if (q && !u.displayName.toLowerCase().includes(q) && !u.username.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (userFilter === 'top') {
      list = [...list].sort((a, b) => b.points - a.points);
    }
    return list;
  }, [props.allUsers, userSearch, userFilter]);

  const totalStudySeconds = props.allUsers.reduce((acc, u) => acc + (u.studySeconds || 0), 0);
  const avgStars = props.ratings.length
    ? (props.ratings.reduce((a, r) => a + r.stars, 0) / props.ratings.length).toFixed(1)
    : '—';

  return (
    <div className="space-y-6 pb-10">
      {/* Dark Admin Header */}
      <div className="rounded-[24px] bg-[#132028] border border-[#233946] p-5 sm:p-6 text-[#F4F9FB]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              onClick={props.onBack}
              className="w-10 h-10 rounded-[12px] bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="العودة"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-[14px] bg-[#3A2900] text-[#FFD452] flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
                لوحة تحكم الأدمن (@A)
              </h1>
              <p className="text-xs font-display font-bold text-[#FFD452] mt-0.5">
                صلاحية كاملة · {pendingQuestions.length + pendingUserReqs.length + pendingNameReqs.length} طلبات بانتظار المراجعة
              </p>
            </div>
          </div>
          {toast && (
            <div className="rounded-[10px] bg-[#0F3613] border border-[#42B84A]/50 text-[#D9F7DB] px-3.5 py-2 text-xs font-display font-bold">
              {toast}
            </div>
          )}
        </div>

        {/* 12 Horizontal Scrollable Section Tabs */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {ADMIN_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setSection(t.id)}
              className={`px-3.5 py-2 rounded-[10px] text-xs font-display font-bold whitespace-nowrap shrink-0 transition ${
                section === t.id
                  ? 'bg-[#00D4E8] text-[#111D24]'
                  : 'bg-[#182A35] text-[#CBDCE3] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW */}
      {section === 'overview' && (
        <div className="space-y-6">
          {/* External JSON Questions Bank Banner */}
          <div className="rounded-[20px] bg-gradient-to-l from-[#043038] to-[#132028] border border-[#00D4E8]/45 p-5 flex flex-wrap items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-[14px] bg-[#00D4E8]/20 text-[#00D4E8] flex items-center justify-center shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">
                  ربط بنك الأسئلة الخارجي (JSON)
                </h2>
                <p className="text-xs text-[#CBDCE3] mt-0.5 tabular-nums">
                  {props.externalBankMeta?.enabled
                    ? `${props.externalBankMeta.label} · ${props.externalBankMeta.totalCount} سؤال · الإصدار ${props.externalBankMeta.version}`
                    : 'غير مربوط بعد — يتيح تحميل آلاف الأسئلة بصفر قراءات من Firestore'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowExtBank(true)}
              className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs px-4 py-2.5"
            >
              إعداد وربط البنك
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Quick Publish Question */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!qPrompt.trim()) return;
                const item: QuestionItem = {
                  id: `off_${Date.now()}`,
                  subjectId: qSubj,
                  chapter: qChap,
                  type: qType,
                  source: 'official',
                  status: 'approved',
                  prompt: qPrompt.trim(),
                  options: qType === 'MCQ' ? qOpts.filter(Boolean) : qType === 'TRUE_FALSE' ? ['صح', 'خطأ'] : undefined,
                  correctIndex: qType === 'MCQ' || qType === 'TRUE_FALSE' ? qCorrect : undefined,
                  modelAnswer: qType !== 'MCQ' && qType !== 'TRUE_FALSE' ? qAnswer.trim() : undefined,
                  authorId: 'admin',
                  authorName: 'دكان الثالث متوسط',
                  points: qPts,
                  createdAt: new Date().toISOString(),
                };
                await props.onPublishQuestions([item]);
                setQPrompt('');
                setQAnswer('');
                setQOpts(['', '', '', '']);
                flash('تم نشر السؤال الرسمي بنجاح');
              }}
              className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-base">نشر سؤال جديد سريع</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <select value={qSubj} onChange={(e) => setQSubj(e.target.value as SubjectId)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-xs">
                  {ALL_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={qChap} onChange={(e) => setQChap(e.target.value)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-xs">
                  {CHAPTERS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-[1fr_90px] gap-2.5">
                <select value={qType} onChange={(e) => setQType(e.target.value as QuestionType)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-xs">
                  {QUESTION_TYPES.map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>)}
                </select>
                <input type="number" value={qPts} onChange={(e) => setQPts(Number(e.target.value))} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-xs tabular-nums" placeholder="نقاط" />
              </div>
              <textarea rows={2} required value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="نص السؤال..." className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
              {qType === 'MCQ' ? (
                <div className="grid grid-cols-2 gap-2">
                  {qOpts.map((o, i) => (
                    <label key={i} className="flex items-center gap-1.5 text-xs">
                      <input type="radio" checked={qCorrect === i} onChange={() => setQCorrect(i)} />
                      <input value={o} onChange={(e) => { const c = [...qOpts]; c[i] = e.target.value; setQOpts(c); }} placeholder={`خيار ${i + 1}`} className="w-full rounded-[8px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-2.5 py-1.5" />
                    </label>
                  ))}
                </div>
              ) : qType === 'TRUE_FALSE' ? (
                <div className="flex gap-4 text-xs">
                  <label><input type="radio" checked={qCorrect === 0} onChange={() => setQCorrect(0)} /> صح</label>
                  <label><input type="radio" checked={qCorrect === 1} onChange={() => setQCorrect(1)} /> خطأ</label>
                </div>
              ) : (
                <input value={qAnswer} onChange={(e) => setQAnswer(e.target.value)} placeholder="الإجابة النموذجية" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
              )}
              <button type="submit" className="w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs py-2.5">
                نشر السؤال
              </button>
            </form>

            {/* Broadcast Notification */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim() || !notifBody.trim()) return;
                await props.onBroadcastNotif(notifTitle.trim(), notifBody.trim(), notifTarget.replace(/^@/, '').trim() || undefined);
                setNotifTitle('');
                setNotifBody('');
                setNotifTarget('');
                flash('تم إرسال الإشعار بنجاح');
              }}
              className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-base">بث إشعار للجميع أو لطالب محدد</h3>
              <input value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} required placeholder="عنوان الإشعار" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
              <textarea rows={3} value={notifBody} onChange={(e) => setNotifBody(e.target.value)} required placeholder="نص الإشعار..." className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
              <input value={notifTarget} onChange={(e) => setNotifTarget(e.target.value)} dir="ltr" placeholder="اتركه فارغاً للجميع أو اكتب @username" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
              <button type="submit" className="w-full flex items-center justify-center gap-2 rounded-[10px] bg-[#FFB820] text-[#111D24] font-display font-bold text-xs py-2.5">
                <Send className="w-4 h-4" />
                <span>إرسال الإشعار</span>
              </button>
            </form>
          </div>

          {/* Bulk JSON/CSV Import */}
          <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#00D4E8]" />
              <span>استيراد جماعي للأسئلة (JSON / CSV)</span>
            </h3>
            <textarea
              rows={4}
              dir="ltr"
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder='[{"subjectId":"physics","chapter":"الفصل الأول","type":"MCQ","prompt":"...","options":["أ","ب"],"correctIndex":0}]'
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-xs font-mono text-left"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    const parsed = parseQuestionsFromText(bulkJson, qSubj);
                    setBulkPreview(parsed);
                    flash(`تم معاينة ${parsed.length} سؤال`);
                  } catch {
                    flash('صيغة JSON/CSV غير صالحة');
                  }
                }}
                className="rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] px-4 py-2 text-xs font-display font-bold"
              >
                معاينة الأسئلة
              </button>
              {bulkPreview.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await props.onPublishQuestions(bulkPreview);
                    setBulkPreview([]);
                    setBulkJson('');
                    flash('تم استيراد ونشر الأسئلة بنجاح');
                  }}
                  className="rounded-[10px] bg-[#42B84A] text-white px-4 py-2 text-xs font-display font-bold"
                >
                  استيراد ونشر ({bulkPreview.length})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. APPROVALS */}
      {section === 'approvals' && (
        <div className="space-y-5">
          <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
            <h3 className="font-display font-bold text-base">أسئلة الطلاب قيد المراجعة ({pendingQuestions.length})</h3>
            {pendingQuestions.length === 0 ? <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">لا توجد أسئلة بانتظار الموافقة.</p> : pendingQuestions.map((q) => (
              <div key={q.id} className="rounded-[12px] bg-[#F4F8FA] dark:bg-[#132028] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#009DB0] dark:text-[#00D4E8]">{SUBJECT_MAP[q.subjectId]?.shortName} · {QUESTION_TYPE_LABELS[q.type]} · {q.authorName}</p>
                  <p className="text-sm font-medium mt-1">{q.prompt}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => props.onModerateQuestion(q.id, 'approved')} className="p-2 rounded-lg bg-[#42B84A] text-white"><Check className="w-4 h-4" /></button>
                  <button onClick={() => props.onModerateQuestion(q.id, 'rejected')} className="p-2 rounded-lg bg-[#E85151] text-white"><X className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
            <h3 className="font-display font-bold text-base">طلبات تغيير اليوزر ({pendingUserReqs.length})</h3>
            {pendingUserReqs.length === 0 ? <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">لا توجد طلبات معلقة.</p> : pendingUserReqs.map((r) => (
              <div key={r.id} className="rounded-[12px] bg-[#F4F8FA] dark:bg-[#132028] p-4 flex items-center justify-between gap-3">
                <p className="text-sm">من <strong dir="ltr">@{r.currentUsername}</strong> إلى <strong dir="ltr" className="text-[#00D4E8]">@{r.requestedUsername}</strong></p>
                <div className="flex gap-2">
                  <button onClick={() => props.onModerateUsernameReq(r, true)} className="px-3 py-1.5 rounded-lg bg-[#42B84A] text-white text-xs font-bold">قبول</button>
                  <button onClick={() => props.onModerateUsernameReq(r, false, 'غير متاح')} className="px-3 py-1.5 rounded-lg bg-[#E85151] text-white text-xs font-bold">رفض</button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
            <h3 className="font-display font-bold text-base">طلبات تغيير الاسم الظاهر ({pendingNameReqs.length})</h3>
            {pendingNameReqs.length === 0 ? <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">لا توجد طلبات معلقة.</p> : pendingNameReqs.map((r) => (
              <div key={r.id} className="rounded-[12px] bg-[#F4F8FA] dark:bg-[#132028] p-4 flex items-center justify-between gap-3">
                <p className="text-sm">من <strong>{r.currentName}</strong> إلى <strong className="text-[#00D4E8]">{r.requestedName}</strong></p>
                <div className="flex gap-2">
                  <button onClick={() => props.onModerateNameReq(r, true)} className="px-3 py-1.5 rounded-lg bg-[#42B84A] text-white text-xs font-bold">قبول</button>
                  <button onClick={() => props.onModerateNameReq(r, false, 'مرفوض')} className="px-3 py-1.5 rounded-lg bg-[#E85151] text-white text-xs font-bold">رفض</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. LIBRARY */}
      {section === 'library' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!libTitle.trim() || !libUrl.trim()) return;
              await props.onSaveLibraryItem({
                id: `lib_${Date.now()}`,
                title: libTitle.trim(),
                subjectId: libSubj,
                fileType: libType,
                extension: libExt,
                sizeLabel: libSize,
                price: libPrice,
                urlEncoded: encodeLink(libUrl),
                createdAt: new Date().toISOString(),
              });
              setLibTitle('');
              setLibUrl('');
              flash('تم إضافة الملف للمكتبة');
            }}
            className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <input value={libTitle} onChange={(e) => setLibTitle(e.target.value)} required placeholder="عنوان الملزمة / الملف" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <select value={libSubj} onChange={(e) => setLibSubj(e.target.value as SubjectId)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              {ALL_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={libType} onChange={(e) => setLibType(e.target.value as LibraryFileType)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              {(Object.keys(LIBRARY_FILE_TYPE_LABELS) as LibraryFileType[]).map((t) => <option key={t} value={t}>{LIBRARY_FILE_TYPE_LABELS[t]}</option>)}
            </select>
            <input value={libExt} onChange={(e) => setLibExt(e.target.value)} placeholder="الامتداد (PDF)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <input value={libSize} onChange={(e) => setLibSize(e.target.value)} placeholder="الحجم (3.2 MB)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <input type="number" value={libPrice} onChange={(e) => setLibPrice(Number(e.target.value))} placeholder="السعر بالنقاط (0=مجاني)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums" />
            <input value={libUrl} onChange={(e) => setLibUrl(e.target.value)} required dir="ltr" placeholder="https://... (سيتم تشفير الرابط)" className="sm:col-span-2 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
            <button type="submit" className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-2.5 flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {props.libraryItems.map((item) => (
              <div key={item.id} className="rounded-[14px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm truncate">{item.title}</p>
                  <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">{SUBJECT_MAP[item.subjectId]?.shortName} · {item.extension} · {item.price === 0 ? 'مجاني' : `${item.price} نقطة`}</p>
                </div>
                <button onClick={() => props.onDeleteLibraryItem(item.id)} className="p-2 text-[#E85151] hover:bg-[#FFE4E4] dark:hover:bg-[#3B1212] rounded-lg"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. STORE */}
      {section === 'store' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const handle = stHandle.replace(/^@/, '').trim().toUpperCase();
              if (!handle || handle === 'A') return;
              await props.onSaveStoreUsername({
                id: handle.toLowerCase(),
                handle,
                price: stPrice,
                available: true,
                rarity: stRarity,
              });
              setStHandle('');
              flash(`تم إضافة اليوزر @${handle} للمتجر`);
            }}
            className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 flex flex-wrap items-center gap-3"
          >
            <input value={stHandle} onChange={(e) => setStHandle(e.target.value)} maxLength={4} dir="ltr" required placeholder="مثال: VIP" className="w-36 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
            <input type="number" value={stPrice} onChange={(e) => setStPrice(Number(e.target.value))} placeholder="السعر" className="w-28 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums" />
            <select value={stRarity} onChange={(e) => setStRarity(e.target.value as StoreUsername['rarity'])} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              <option value="legendary">أسطوري</option>
              <option value="rare">نادر</option>
              <option value="special">مميز</option>
            </select>
            <button type="submit" className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm px-5 py-2.5">إضافة للمتجر</button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {props.storeUsernames.map((u) => (
              <div key={u.id} className="rounded-[14px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between">
                <div>
                  <p className="font-display font-bold text-base" dir="ltr">@{u.handle}</p>
                  <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">{u.price} · {u.available ? 'متاح' : 'مباع'}</p>
                </div>
                <button onClick={() => props.onDeleteStoreUsername(u.id)} className="text-[#E85151] p-1.5"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. USERS */}
      {section === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="ابحث بالاسم أو اليوزر..." className="flex-1 min-w-[200px] rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-white dark:bg-[#0C1419] px-3 py-2 text-sm" />
            {(['all', 'active', 'banned', 'top'] as const).map((f) => (
              <button key={f} onClick={() => setUserFilter(f)} className={`px-3.5 py-2 rounded-[10px] text-xs font-display font-bold ${userFilter === f ? 'bg-[#00D4E8] text-[#111D24]' : 'bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D]'}`}>
                {f === 'all' ? 'الكل' : f === 'active' ? 'نشط' : f === 'banned' ? 'محظور' : 'الأعلى نقاطاً'}
              </button>
            ))}
          </div>

          <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] divide-y divide-[#CBDCE3]/60 dark:divide-[#1E323D]">
            {filteredUsers.map((u) => (
              <div key={u.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-sm">
                    {u.displayName} <span className="text-[#009DB0] dark:text-[#00D4E8]" dir="ltr">@{u.username}</span>
                    {u.isBanned && <span className="mr-2 text-xs text-[#E85151]">(محظور)</span>}
                  </p>
                  <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                    {u.points} نقطة · {u.correctCount} صح · {formatArabicDuration(u.studySeconds)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => props.onUpdateUserAdmin(u.uid, { points: u.points + 10 })}
                    className="rounded-[8px] bg-[#FFF3D1] dark:bg-[#3A2900] text-[#FFB820] text-xs font-bold px-3 py-1.5"
                  >
                    +10 نقاط
                  </button>
                  <button
                    onClick={() => props.onUpdateUserAdmin(u.uid, { isBanned: !u.isBanned })}
                    className={`rounded-[8px] text-xs font-bold px-3 py-1.5 flex items-center gap-1 ${u.isBanned ? 'bg-[#D9F7DB] dark:bg-[#0F3613] text-[#42B84A]' : 'bg-[#FFE4E4] dark:bg-[#3B1212] text-[#E85151]'}`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{u.isBanned ? 'فك الحظر' : 'حظر'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. CUSTOMIZE */}
      {section === 'customize' && (
        <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
          <h3 className="font-display font-bold text-base">التخصيص والنصوص الرئيسية</h3>
          <label className="block text-xs space-y-1">
            <span className="font-display font-semibold">نص شريط التنبيه العلوي</span>
            <input value={custDraft.tickerText} onChange={(e) => setCustDraft((p) => ({ ...p, tickerText: e.target.value }))} className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="font-display font-semibold">عنوان بانر الترحيب</span>
            <input value={custDraft.heroTitle} onChange={(e) => setCustDraft((p) => ({ ...p, heroTitle: e.target.value }))} className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="font-display font-semibold">وصف بانر الترحيب</span>
            <textarea rows={2} value={custDraft.heroSubtitle} onChange={(e) => setCustDraft((p) => ({ ...p, heroSubtitle: e.target.value }))} className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="font-display font-semibold">عنوان قسم الوزاريات</span>
            <input value={custDraft.ministerialTitle} onChange={(e) => setCustDraft((p) => ({ ...p, ministerialTitle: e.target.value }))} className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="font-display font-semibold">نص إشعار الترحيب</span>
            <input value={custDraft.welcomeNotifText} onChange={(e) => setCustDraft((p) => ({ ...p, welcomeNotifText: e.target.value }))} className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
          </label>
          <button
            onClick={async () => {
              await props.onSaveConfig(custDraft);
              flash('تم حفظ التخصيصات');
            }}
            className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm px-6 py-2.5"
          >
            حفظ التخصيصات
          </button>
        </div>
      )}

      {/* 7. LIVE BOARD */}
      {section === 'live_board' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!lbTitle.trim()) return;
              await props.onSaveLiveBoardItem({
                id: `live_${Date.now()}`,
                kind: lbKind,
                title: lbTitle.trim(),
                body: lbBody.trim(),
                order: props.liveBoard.length + 1,
                active: true,
              });
              setLbTitle('');
              setLbBody('');
              flash('تم إضافة العنصر للسبورة الحية');
            }}
            className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3"
          >
            <select value={lbKind} onChange={(e) => setLbKind(e.target.value as 'announcement' | 'question')} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              <option value="announcement">إعلان حي</option>
              <option value="question">سؤال يومي</option>
            </select>
            <input value={lbTitle} onChange={(e) => setLbTitle(e.target.value)} required placeholder="العنوان" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <textarea rows={2} value={lbBody} onChange={(e) => setLbBody(e.target.value)} required placeholder="المحتوى أو السؤال" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
            <button type="submit" className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs px-5 py-2.5">نشر بالسبورة الحية</button>
          </form>

          {props.liveBoard.map((item) => (
            <div key={item.id} className="rounded-[14px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold text-sm">{item.title}</p>
                <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">{item.body}</p>
              </div>
              <button onClick={() => props.onDeleteLiveBoardItem(item.id)} className="text-[#E85151] p-2"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 8. AD BOARD */}
      {section === 'ad_board' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!adTitle.trim()) return;
              await props.onSaveAdBoardItem({
                id: `ad_${Date.now()}`,
                type: adType,
                title: adTitle.trim(),
                content: adContent.trim(),
                mediaUrl: adMedia.trim() || undefined,
                linkUrl: adLink.trim() || undefined,
                aspectRatio: adRatio,
                order: props.adBoard.length + 1,
                active: true,
              });
              setAdTitle('');
              setAdContent('');
              setAdMedia('');
              setAdLink('');
              flash('تم إضافة الإعلان');
            }}
            className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <select value={adType} onChange={(e) => setAdType(e.target.value as AdItemType)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              <option value="text">نص</option>
              <option value="image">صورة</option>
              <option value="video">فيديو</option>
              <option value="link">رابط</option>
              <option value="file">ملف</option>
            </select>
            <select value={adRatio} onChange={(e) => setAdRatio(e.target.value as AdAspectRatio)} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
              <option value="1:1">1:1</option>
              <option value="9:16">9:16</option>
              <option value="auto">تلقائي</option>
            </select>
            <input value={adTitle} onChange={(e) => setAdTitle(e.target.value)} required placeholder="عنوان الإعلان" className="sm:col-span-2 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <input value={adMedia} onChange={(e) => setAdMedia(e.target.value)} dir="ltr" placeholder="رابط الصورة/الفيديو (اختياري)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
            <input value={adLink} onChange={(e) => setAdLink(e.target.value)} dir="ltr" placeholder="رابط الوجهة (اختياري)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
            <textarea rows={2} value={adContent} onChange={(e) => setAdContent(e.target.value)} placeholder="وصف الإعلان" className="sm:col-span-2 rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
            <button type="submit" className="sm:col-span-2 rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-2.5">نشر بالسبورة الإعلانية</button>
          </form>

          {props.adBoard.map((a) => (
            <div key={a.id} className="rounded-[14px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold text-sm">{a.title}</p>
                <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">{a.type} · {a.aspectRatio}</p>
              </div>
              <button onClick={() => props.onDeleteAdBoardItem(a.id)} className="text-[#E85151] p-2"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 9. REPORTS */}
      {section === 'reports' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'المستخدمون', val: props.allUsers.length },
              { label: 'الأسئلة', val: props.questions.length },
              { label: 'الملازم', val: props.libraryItems.length },
              { label: 'متوسط النجوم', val: avgStars },
              { label: 'مدة الدراسة الكلية', val: formatArabicDuration(totalStudySeconds) },
            ].map((k) => (
              <div key={k.label} className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4">
                <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">{k.label}</p>
                <p className="font-display font-bold text-xl mt-1 tabular-nums text-[#009DB0] dark:text-[#00D4E8]">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
            <h3 className="font-display font-bold text-base">تقييمات الطلاب ({props.ratings.length})</h3>
            {props.ratings.length === 0 ? <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">لا توجد تقييمات بعد.</p> : props.ratings.map((r) => (
              <div key={r.userId} className="rounded-[12px] bg-[#F4F8FA] dark:bg-[#132028] p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-xs">{r.displayName || 'طالب'} (@{r.username || 'user'})</span>
                  <span className="flex items-center gap-0.5 text-[#FFB820] text-xs font-bold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#FFB820]" /> {r.stars}
                  </span>
                </div>
                {r.comment && <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">{r.comment}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. UPDATES */}
      {section === 'updates' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await props.onPublishUpdate({
              releaseId: `rel_${Date.now()}`,
              version: updVer.trim(),
              title: updTitle.trim(),
              notes: updNotes.trim(),
              mode: updMode,
              externalUrl: updMode === 'external' ? updUrl.trim() : undefined,
              publishedAt: new Date().toISOString(),
            });
            flash('تم نشر إشعار التحديث الجديد لجميع الطلاب');
          }}
          className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3"
        >
          <h3 className="font-display font-bold text-base">نشر تحديث (غير إجباري)</h3>
          <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
            يظهر إشعار التحديث للطلاب مرة واحدة فقط لكل إصدار (releaseId) مع زر إغلاق وزر «لاحقاً».
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={updVer} onChange={(e) => setUpdVer(e.target.value)} required placeholder="رقم الإصدار (1.1.0)" className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
            <select value={updMode} onChange={(e) => setUpdMode(e.target.value as 'internal' | 'external')} className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm">
              <option value="internal">مزامنة داخلية (Internal Sync)</option>
              <option value="external">رابط خارجي</option>
            </select>
          </div>
          <input value={updTitle} onChange={(e) => setUpdTitle(e.target.value)} required placeholder="عنوان التحديث" className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm" />
          {updMode === 'external' && (
            <input value={updUrl} onChange={(e) => setUpdUrl(e.target.value)} dir="ltr" placeholder="https://..." className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm text-left" />
          )}
          <textarea rows={3} value={updNotes} onChange={(e) => setUpdNotes(e.target.value)} placeholder="ملاحظات الإصدار..." className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm" />
          <button type="submit" className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm px-6 py-2.5">نشر التحديث</button>
        </form>
      )}

      {/* 11. ADVANCED 36 SETTINGS */}
      {section === 'advanced' && (
        <Advanced36SettingsPanel
          config={props.config}
          onSaveConfig={props.onSaveConfig}
          onBulkGrantPoints={props.onBulkGrantPoints}
          onUnifyQuestionPoints={props.onUnifyQuestionPoints}
        />
      )}

      {/* 12. WORD AI VAULT */}
      {section === 'word_ai' && (
        <WordAIVaultPanel onPublishQuestions={props.onPublishQuestions} />
      )}

      {showExtBank && (
        <ExternalBankModal
          current={props.externalBankMeta}
          onClose={() => setShowExtBank(false)}
          onSaveMeta={async (meta, notify) => {
            await props.onSaveExternalBank(meta, notify);
            flash('تم حفظ رابط بنك الأسئلة الخارجي بنجاح');
          }}
        />
      )}
    </div>
  );
};
