import type { AppConfig, ExportThemeId, LibraryFileType, QuestionType, SubjectInfo } from '../types';

export const ADMIN_EMAIL = 'mustfacanva@gmail.com';
export const ADMIN_USERNAME = 'A';

export const BRAND_IMAGES = {
  logo: '/src/assets/images/dukan_logo_emblem_1798681876200.jpg',
  splash: '/src/assets/images/dukan_splash_storefront_1798681876580.jpg',
  hero: '/src/assets/images/dukan_hero_banner_1798681875963.jpg',
  mysteryBox: '/src/assets/images/dukan_mystery_box_1798681876684.jpg',
};

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'islamic',
    name: 'التربية الإسلامية',
    shortName: 'إسلامية',
    color: '#2ECC71',
    bgLight: '#E8FBF0',
    bgDark: '#0D2E1B',
    iconKey: 'landmark',
    description: 'القرآن الكريم، الحديث الشريف، والتهذيب',
  },
  {
    id: 'arabic',
    name: 'اللغة العربية',
    shortName: 'عربي',
    color: '#00D4E8',
    bgLight: '#D6F7FB',
    bgDark: '#043038',
    iconKey: 'book-open',
    description: 'القواعد، الأدب والنصوص، والإملاء',
  },
  {
    id: 'english',
    name: 'اللغة الإنكليزية',
    shortName: 'إنكليزي',
    color: '#4A90E2',
    bgLight: '#E6F1FC',
    bgDark: '#0F2540',
    iconKey: 'languages',
    description: 'القواعد، القطع الوزارية، والإنشاءات',
  },
  {
    id: 'math',
    name: 'الرياضيات',
    shortName: 'رياضيات',
    color: '#FFB820',
    bgLight: '#FFF3D1',
    bgDark: '#3A2900',
    iconKey: 'calculator',
    description: 'الجبر، الهندسة، المعادلات، والإحصاء',
  },
  {
    id: 'physics',
    name: 'الفيزياء',
    shortName: 'فيزياء',
    color: '#9B59B6',
    bgLight: '#F4EAF8',
    bgDark: '#2A1436',
    iconKey: 'zap',
    description: 'الكهربائية، المغناطيسية، والطاقة',
  },
  {
    id: 'chemistry',
    name: 'الكيمياء',
    shortName: 'كيمياء',
    color: '#E85151',
    bgLight: '#FFE4E4',
    bgDark: '#3B1212',
    iconKey: 'flask-conical',
    description: 'التركيب الذري، العناصر، والمركبات',
  },
  {
    id: 'biology',
    name: 'الأحياء',
    shortName: 'أحياء',
    color: '#1ABC9C',
    bgLight: '#E1F9F4',
    bgDark: '#0A3129',
    iconKey: 'dna',
    description: 'جسم الإنسان وأجهزته الحيوية وصحته',
  },
  {
    id: 'social',
    name: 'الاجتماعيات',
    shortName: 'اجتماعيات',
    color: '#E67E22',
    bgLight: '#FDEFE2',
    bgDark: '#38200A',
    iconKey: 'globe',
    description: 'الجغرافية، التاريخ، والوطنية',
  },
];

export const MINISTERIAL_SUBJECT: SubjectInfo = {
  id: 'ministerial',
  name: 'الوزاريات والامتحانات',
  shortName: 'الوزاريات',
  color: '#E85151',
  bgLight: '#FFE4E4',
  bgDark: '#3B1212',
  iconKey: 'clipboard-check',
  description: 'النسخ الوزارية وحلولها النموذجية لجميع السنوات',
};

export const ALL_SUBJECTS: SubjectInfo[] = [...SUBJECTS, MINISTERIAL_SUBJECT];

export const SUBJECT_MAP: Record<string, SubjectInfo> = Object.fromEntries(
  ALL_SUBJECTS.map((s) => [s.id, s])
);

export const CHAPTERS: string[] = [
  'الفصل الأول',
  'الفصل الثاني',
  'الفصل الثالث',
  'الفصل الرابع',
  'الفصل الخامس',
  'الفصل السادس',
  'الفصل السابع',
  'الفصل الثامن',
  'الفصل التاسع',
  'مراجعة عامة / وزاريات',
];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  MCQ: 'اختيارات',
  TRUE_FALSE: 'صح وخطأ',
  DEFINE: 'عرّف',
  EXPLAIN: 'علّل',
  ENUMERATE: 'عدّد',
  LOCATION: 'ما موقع',
  FUNCTION: 'ما وظيفة',
  FILL_BLANK: 'فراغات',
  COMPARE: 'قارن',
  SHORT_ANSWER: 'سؤال وجواب',
};

export const QUESTION_TYPES: QuestionType[] = [
  'MCQ',
  'TRUE_FALSE',
  'DEFINE',
  'EXPLAIN',
  'ENUMERATE',
  'LOCATION',
  'FUNCTION',
  'FILL_BLANK',
  'COMPARE',
  'SHORT_ANSWER',
];

export const LIBRARY_FILE_TYPE_LABELS: Record<LibraryFileType, string> = {
  malzama: 'ملزمة',
  summary: 'ملخص',
  ministerial: 'أسئلة وزارية',
  book: 'كتاب / ملف',
  pdf: 'PDF',
  docx: 'Word (DOCX)',
  xlsx: 'Excel (XLSX)',
  pptx: 'PowerPoint (PPTX)',
  image: 'صورة',
  video: 'فيديو',
  audio: 'صوت',
  zip: 'أرشيف (ZIP)',
  link: 'رابط',
};

export const DEFAULT_APP_CONFIG: AppConfig = {
  tickerText: 'أهلاً بك في دكان الثالث متوسط — استعد للامتحان الوزاري يومياً وحلّ الأسئلة لكسب النقاط واليوزرات النادرة!',
  heroTitle: 'كل ما تحتاجه للتفوق في الثالث متوسط',
  heroSubtitle: 'بنك أسئلة وزاري، ملازم مرتبة، وتحديات مباشرة مع زملائك في مكان واحد ويعمل حتى بدون إنترنت.',
  ministerialTitle: 'قسم الوزاريات والامتحانات الشاملة',
  welcomeNotifText: 'مرحباً بك في دكان الثالث متوسط! افتح صندوقك اليومي واجمع النقاط.',
  maintenanceMode: false,
  maintenanceMessage: 'نجري تحديثاً سريعاً لتحسين أداء المنصة، سنعود خلال دقائق.',

  showHeroBanner: true,
  showSubjectsGrid: true,
  showLiveBoard: true,
  showAdBoard: true,
  showMysteryBox: true,
  showLeaderboard: true,
  showMinisterialSection: true,
  showLibraryTab: true,
  showQuizTab: true,
  showChallengeTab: true,
  showStoreTab: true,
  showRatingCard: true,
  showShareButton: true,
  showStreakBadge: true,
  showPointsBadge: true,

  allowMarketQuestions: true,
  allowLibraryDownload: true,
  allowFileSharing: true,
  allowUsernameRequests: true,
  allowDisplayNameRequests: true,
  showExplanationAfterAnswer: true,
  showQuestionAuthor: true,

  allowGiftUsername: true,
  mysteryBoxMinPoints: 5,
  mysteryBoxMaxPoints: 35,
  mysteryBoxCooldownHours: 24,
  defaultOfficialPoints: 2,
  defaultMarketPoints: 2,

  defaultNotifIntervalHours: 3,
  defaultNotifStartHour: 9,
  defaultNotifEndHour: 22,
};

export const EXPORT_THEMES: Record<
  ExportThemeId,
  {
    name: string;
    bg: string;
    cardBg: string;
    questionColor: string;
    answerColor: string;
    accentColor: string;
    borderColor: string;
  }
> = {
  classic: {
    name: 'أبيض كلاسيكي',
    bg: '#F8FAFC',
    cardBg: '#FFFFFF',
    questionColor: '#111D24',
    answerColor: '#334E5E',
    accentColor: '#009DB0',
    borderColor: '#CBDCE3',
  },
  cream: {
    name: 'ورقي كريمي',
    bg: '#F3DFC1',
    cardBg: '#FFFDF8',
    questionColor: '#2B2114',
    answerColor: '#5B4631',
    accentColor: '#C47D12',
    borderColor: '#E2C9A3',
  },
  'dukan-cyan': {
    name: 'سماوي دكان',
    bg: '#D6F7FB',
    cardBg: '#FFFFFF',
    questionColor: '#0B242B',
    answerColor: '#1F5360',
    accentColor: '#009DB0',
    borderColor: '#8BE1EC',
  },
  'night-navy': {
    name: 'كحلي ليلي',
    bg: '#132028',
    cardBg: '#182A35',
    questionColor: '#F4F9FB',
    answerColor: '#B8CEDB',
    accentColor: '#00D4E8',
    borderColor: '#233946',
  },
  emerald: {
    name: 'زمردي هادئ',
    bg: '#E8FBF0',
    cardBg: '#FFFFFF',
    questionColor: '#0D2E1B',
    answerColor: '#2C5E41',
    accentColor: '#1ABC9C',
    borderColor: '#A9E6C5',
  },
  'luxury-dark': {
    name: 'داكن فاخر',
    bg: '#000000',
    cardBg: '#0C1419',
    questionColor: '#F4F9FB',
    answerColor: '#9EB5C2',
    accentColor: '#FFB820',
    borderColor: '#1E323D',
  },
};

export function formatArabicDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hours > 0) {
    return `${hours} ساعة و ${mins} دقيقة`;
  }
  if (mins > 0) {
    return `${mins} دقيقة`;
  }
  return `${s} ثانية`;
}

export function encodeLink(raw: string): string {
  try {
    return btoa(unescape(encodeURIComponent(raw.trim())));
  } catch {
    return raw.trim();
  }
}

export function decodeLink(encoded: string): string {
  if (!encoded) return '';
  if (/^https?:\/\//i.test(encoded)) return encoded;
  try {
    return decodeURIComponent(escape(atob(encoded)));
  } catch {
    return encoded;
  }
}

export function convertDirectDownloadUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  // Google Drive file link -> direct download bypassing confirmation page
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (trimmed.includes('drive.google.com') && driveMatch) {
    return `https://drive.usercontent.google.com/download?id=${driveMatch[1]}&export=download&confirm=t`;
  }
  // GitHub blob -> raw
  if (trimmed.includes('github.com') && trimmed.includes('/blob/')) {
    return trimmed
      .replace('github.com', 'raw.githubusercontent.com')
      .replace('/blob/', '/');
  }
  // Dropbox -> dl=1
  if (trimmed.includes('dropbox.com')) {
    try {
      const u = new URL(trimmed);
      u.searchParams.set('dl', '1');
      return u.toString();
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}
