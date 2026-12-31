export type SubjectId =
  | 'islamic'
  | 'arabic'
  | 'english'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'social'
  | 'ministerial';

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  shortName: string;
  color: string;
  bgLight: string;
  bgDark: string;
  iconKey: string;
  description: string;
}

export type QuestionType =
  | 'MCQ'
  | 'TRUE_FALSE'
  | 'DEFINE'
  | 'EXPLAIN'
  | 'ENUMERATE'
  | 'LOCATION'
  | 'FUNCTION'
  | 'FILL_BLANK'
  | 'COMPARE'
  | 'SHORT_ANSWER';

export type QuestionSource = 'official' | 'market';
export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export interface QuestionItem {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  type: QuestionType;
  source: QuestionSource;
  status: ModerationStatus;
  prompt: string;
  imageUrl?: string;
  options?: string[];
  correctIndex?: number;
  modelAnswer?: string;
  explanation?: string;
  authorId: string;
  authorName: string;
  points: number;
  createdAt?: string;
  isExternal?: boolean;
}

export type LibraryFileType =
  | 'malzama'
  | 'summary'
  | 'ministerial'
  | 'book'
  | 'pdf'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'image'
  | 'video'
  | 'audio'
  | 'zip'
  | 'link';

export interface LibraryItem {
  id: string;
  title: string;
  subjectId: SubjectId;
  chapter?: string;
  fileType: LibraryFileType;
  extension: string;
  sizeLabel: string;
  price: number;
  urlEncoded: string;
  description?: string;
  createdAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  photoURL?: string;
  points: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  lastStreakDate?: string;
  studySeconds: number;
  sessionCount: number;
  isBanned: boolean;
  ownedUsernames?: string[];
  purchasedLibraryIds?: string[];
  lastMysteryBoxAt?: string;
  lastActiveAt?: string;
  createdAt?: string;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  notificationEnabled: boolean;
  soundEnabled: boolean;
  notifIntervalHours: 1 | 2 | 3 | 6;
  notifStartHour: number;
  notifEndHour: number;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  username: string;
  photoURL?: string;
  points: number;
  correctCount: number;
  streak: number;
}

export interface UsernameRequest {
  id: string;
  userId: string;
  currentUsername: string;
  requestedUsername: string;
  status: ModerationStatus;
  adminNote?: string;
  createdAt?: string;
}

export interface DisplayNameRequest {
  id: string;
  userId: string;
  currentName: string;
  requestedName: string;
  status: ModerationStatus;
  adminNote?: string;
  createdAt?: string;
}

export interface StoreUsername {
  id: string;
  handle: string;
  price: number;
  available: boolean;
  ownerUid?: string;
  rarity: 'legendary' | 'rare' | 'special';
}

export interface MatchRoom {
  id: string;
  subjectId: SubjectId;
  mode: 'random' | 'direct';
  targetUsername?: string;
  hostUid: string;
  hostName: string;
  hostUsername: string;
  hostScore: number;
  guestUid?: string;
  guestName?: string;
  guestUsername?: string;
  guestScore: number;
  status: 'waiting' | 'active' | 'finished';
  winnerUid?: string;
  currentIndex: number;
  questionIds?: string[];
  createdAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  targetUid: string; // 'all' or specific uid
  targetUsername?: string;
  createdAt?: string;
}

export interface LiveBoardItem {
  id: string;
  kind: 'question' | 'announcement';
  title: string;
  body: string;
  imageUrl?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  points?: number;
  order: number;
  active: boolean;
}

export type AdAspectRatio = '16:9' | '4:3' | '1:1' | '9:16' | 'auto';
export type AdItemType = 'text' | 'image' | 'video' | 'link' | 'file';

export interface AdBoardItem {
  id: string;
  type: AdItemType;
  title: string;
  content?: string;
  mediaUrl?: string;
  linkUrl?: string;
  aspectRatio: AdAspectRatio;
  order: number;
  active: boolean;
}

export interface AppRating {
  userId: string;
  displayName?: string;
  username?: string;
  stars: number;
  comment?: string;
  createdAt?: string;
}

export interface AppConfig {
  // Customization text
  tickerText: string;
  heroTitle: string;
  heroSubtitle: string;
  ministerialTitle: string;
  welcomeNotifText: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;

  // 15 UI visibility toggles
  showHeroBanner: boolean;
  showSubjectsGrid: boolean;
  showLiveBoard: boolean;
  showAdBoard: boolean;
  showMysteryBox: boolean;
  showLeaderboard: boolean;
  showMinisterialSection: boolean;
  showLibraryTab: boolean;
  showQuizTab: boolean;
  showChallengeTab: boolean;
  showStoreTab: boolean;
  showRatingCard: boolean;
  showShareButton: boolean;
  showStreakBadge: boolean;
  showPointsBadge: boolean;

  // 7 permissions & behavior toggles
  allowMarketQuestions: boolean;
  allowLibraryDownload: boolean;
  allowFileSharing: boolean;
  allowUsernameRequests: boolean;
  allowDisplayNameRequests: boolean;
  showExplanationAfterAnswer: boolean;
  showQuestionAuthor: boolean;

  // 6 economy & mystery box controls
  allowGiftUsername: boolean;
  mysteryBoxMinPoints: number;
  mysteryBoxMaxPoints: number;
  mysteryBoxCooldownHours: number;
  defaultOfficialPoints: number;
  defaultMarketPoints: number;

  // Periodic notification defaults
  defaultNotifIntervalHours: 1 | 2 | 3 | 6;
  defaultNotifStartHour: number;
  defaultNotifEndHour: number;
}

export interface UpdateInfo {
  releaseId: string;
  version: string;
  title: string;
  notes: string;
  mode: 'internal' | 'external';
  externalUrl?: string;
  publishedAt: string;
}

export interface ExternalQuestionsBankMeta {
  enabled: boolean;
  label: string;
  url: string;
  version: number;
  totalCount: number;
  subjectCounts: Record<string, number>;
  updatedAt: string;
}

export interface SyncQueueAction {
  id: string;
  type: 'answer' | 'study_time' | 'points';
  payload: Record<string, unknown>;
  createdAt: number;
}

export type MainTab = 'home' | 'library' | 'quiz' | 'challenge' | 'store' | 'profile' | 'admin';

export type ExportThemeId = 'classic' | 'cream' | 'dukan-cyan' | 'night-navy' | 'emerald' | 'luxury-dark';
export type ExportCardStyle = 'card' | 'divider' | 'minimal';
