import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Flame,
  Home,
  Moon,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  OperationType,
  setQuotaExceededListener,
  testFirestoreConnection,
} from './lib/firebase';
import {
  ADMIN_EMAIL,
  ADMIN_USERNAME,
  DEFAULT_APP_CONFIG,
} from './lib/constants';
import {
  cacheExternalQuestions,
  enqueueSyncAction,
  getLocalKV,
  loadAnsweredKeysLocal,
  loadCachedExternalQuestions,
  readSyncQueue,
  removeSyncAction,
  saveAnsweredKeyLocal,
  setOfflineKV,
} from './lib/offlineDb';
import {
  STARTER_AD_BOARD,
  STARTER_LIBRARY,
  STARTER_LIVE_BOARD,
  STARTER_QUESTIONS,
  STARTER_STORE_USERNAMES,
} from './data/curriculumStarter';
import { playSuccessChime, playWrongTone, setSoundEnabled } from './lib/sound';
import type {
  AdBoardItem,
  AppConfig,
  AppRating,
  DisplayNameRequest,
  ExternalQuestionsBankMeta,
  LibraryItem,
  LiveBoardItem,
  MainTab,
  MatchRoom,
  QuestionItem,
  StoreUsername,
  SubjectId,
  SubjectInfo,
  UpdateInfo,
  UserPrivateInfo,
  UserProfile,
  UsernameRequest,
} from './types';
import {
  CelebrationOverlay,
  DukanLogo,
  ErrorBoundary,
  OfflineIndicator,
  PWAInstallButton,
} from './components/BrandUI';
import { SplashStorefront } from './components/SplashStorefront';
import { LoginView } from './components/LoginView';
import { HomeTab } from './components/HomeTab';
import { SubjectSection } from './components/SubjectSection';
import { LibraryTab } from './components/LibraryTab';
import { QuizTab } from './components/QuizTab';
import { ChallengeTab } from './components/ChallengeTab';
import { StoreTab } from './components/StoreTab';
import { ProfileTab } from './components/ProfileTab';
import { AdminDashboard } from './components/AdminDashboard';
import { UpdateBannerModal } from './components/UpdateBannerModal';
import { parseQuestionsFromText } from './components/AdminExtraPanels';

function generateDefaultHandle(uid: string): string {
  return `st_${uid.slice(0, 6).toLowerCase()}`;
}

function generateTwoCharGift(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return chars[Math.floor(Math.random() * chars.length)] + chars[Math.floor(Math.random() * chars.length)];
}

function MainApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dukan_theme') !== 'light';
    } catch {
      return true;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);

  const [tab, setTab] = useState<MainTab>('home');
  const [selectedSubject, setSelectedSubject] = useState<SubjectInfo | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // App Data
  const [config, setConfig] = useState<AppConfig>(() =>
    getLocalKV<AppConfig>('app_config', DEFAULT_APP_CONFIG)
  );
  const [externalBankMeta, setExternalBankMeta] = useState<ExternalQuestionsBankMeta | null>(() =>
    getLocalKV<ExternalQuestionsBankMeta | null>('ext_bank_meta', null)
  );
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const [firestoreQuestions, setFirestoreQuestions] = useState<QuestionItem[]>([]);
  const [externalQuestions, setExternalQuestions] = useState<QuestionItem[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(STARTER_LIBRARY);
  const [liveBoard, setLiveBoard] = useState<LiveBoardItem[]>(STARTER_LIVE_BOARD);
  const [adBoard, setAdBoard] = useState<AdBoardItem[]>(STARTER_AD_BOARD);
  const [storeUsernames, setStoreUsernames] = useState<StoreUsername[]>(STARTER_STORE_USERNAMES);
  const [leaderboard, setLeaderboard] = useState<
    { uid: string; displayName: string; username: string; photoURL?: string; points: number; correctCount: number; streak: number }[]
  >([]);
  const [answeredMap, setAnsweredMap] = useState<Record<string, boolean>>({});
  const [matchRooms, setMatchRooms] = useState<MatchRoom[]>([]);

  // Admin / Profile collections
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [usernameRequests, setUsernameRequests] = useState<UsernameRequest[]>([]);
  const [nameRequests, setNameRequests] = useState<DisplayNameRequest[]>([]);
  const [ratings, setRatings] = useState<AppRating[]>([]);
  const [myRating, setMyRating] = useState<AppRating | null>(null);

  const studySecondsRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('light'), root.classList.remove('dark');
    try {
      localStorage.setItem('dukan_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  // Quota listener
  useEffect(() => {
    setQuotaExceededListener((exceeded) => setQuotaAlert(exceeded));
  }, []);

  // Load cached external questions immediately for zero-read offline access
  useEffect(() => {
    loadCachedExternalQuestions().then((cached) => {
      if (cached.length > 0) setExternalQuestions(cached);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      const adminMatch = !!(u?.email && u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      setIsAdmin(adminMatch);
      setAuthReady(true);
      if (u) {
        testFirestoreConnection().catch(() => {});
      } else {
        setProfile(null);
        setPrivateInfo(null);
      }
    });
    return unsub;
  }, []);

  // Bootstrap user profile & platform data after login
  const syncExternalBankIfNeeded = useCallback(
    async (meta: ExternalQuestionsBankMeta | null) => {
      if (!meta || !meta.enabled || !meta.url) return;
      const cachedVer = getLocalKV<number>('ext_bank_version', 0);
      if (cachedVer === meta.version && externalQuestions.length > 0) return;
      try {
        const res = await fetch('/api/external-bank/fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: meta.url }),
        });
        if (!res.ok) return;
        const data = await res.json();
        const parsed = parseQuestionsFromText(data.text || '');
        if (parsed.length > 0) {
          await cacheExternalQuestions(parsed);
          setExternalQuestions(parsed);
          void setOfflineKV('ext_bank_version', meta.version);
        }
      } catch {
        // Offline safe
      }
    },
    [externalQuestions.length]
  );

  const loadPlatformData = useCallback(
    async (user: User, adminFlag: boolean) => {
      const uid = user.uid;
      setAnsweredMap(loadAnsweredKeysLocal(uid));

      try {
        // 1. User profile
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        const today = new Date().toISOString().slice(0, 10);

        let currentProfile: UserProfile;
        if (!userSnap.exists()) {
          const handle = adminFlag ? ADMIN_USERNAME : generateDefaultHandle(uid);
          currentProfile = {
            uid,
            displayName: user.displayName || (adminFlag ? 'الأدمن' : 'طالب ثالث متوسط'),
            username: handle,
            photoURL: user.photoURL || '',
            points: adminFlag ? 0 : 10,
            correctCount: 0,
            wrongCount: 0,
            streak: 1,
            lastStreakDate: today,
            studySeconds: 0,
            sessionCount: 1,
            isBanned: false,
            ownedUsernames: adminFlag ? [ADMIN_USERNAME] : [],
            purchasedLibraryIds: [],
            createdAt: new Date().toISOString(),
            lastActiveAt: new Date().toISOString(),
          };
          await setDoc(userRef, currentProfile);
          await setDoc(doc(db, 'usernames', handle.toLowerCase()), {
            handle,
            uid,
            reservedAt: new Date().toISOString(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'info'), {
            uid,
            email: user.email || '',
            notificationEnabled: true,
            soundEnabled: true,
            notifIntervalHours: 3,
            notifStartHour: 9,
            notifEndHour: 22,
          });
          await setDoc(doc(db, 'leaderboard', uid), {
            uid,
            displayName: currentProfile.displayName,
            username: currentProfile.username,
            photoURL: currentProfile.photoURL || '',
            points: currentProfile.points,
            correctCount: currentProfile.correctCount,
            streak: currentProfile.streak,
          });
          if (adminFlag) {
            await setDoc(doc(db, 'admins', uid), {
              uid,
              email: user.email || ADMIN_EMAIL,
              handle: ADMIN_USERNAME,
              createdAt: new Date().toISOString(),
            });
          }
        } else {
          currentProfile = userSnap.data() as UserProfile;
          const prevDate = currentProfile.lastStreakDate;
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          const nextStreak =
            prevDate === today ? currentProfile.streak : prevDate === yesterday ? currentProfile.streak + 1 : 1;
          currentProfile = {
            ...currentProfile,
            streak: nextStreak,
            lastStreakDate: today,
            sessionCount: (currentProfile.sessionCount || 0) + 1,
            lastActiveAt: new Date().toISOString(),
          };
          await updateDoc(userRef, {
            streak: nextStreak,
            lastStreakDate: today,
            sessionCount: currentProfile.sessionCount,
            lastActiveAt: currentProfile.lastActiveAt,
          }).catch(() => {});
        }
        setProfile(currentProfile);
        void setOfflineKV(`profile_${uid}`, currentProfile);

        // Private prefs
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
        if (privSnap.exists()) {
          const pInfo = privSnap.data() as UserPrivateInfo;
          setPrivateInfo(pInfo);
          setSoundEnabled(pInfo.soundEnabled ?? true);
        }

        // 2. App meta (config, update_info, questions_bank)
        const cfgSnap = await getDoc(doc(db, 'app_meta', 'app_config'));
        if (cfgSnap.exists()) {
          const merged = { ...DEFAULT_APP_CONFIG, ...(cfgSnap.data() as Partial<AppConfig>) };
          setConfig(merged);
          void setOfflineKV('app_config', merged);
        }

        const updSnap = await getDoc(doc(db, 'app_meta', 'update_info'));
        if (updSnap.exists()) {
          const upd = updSnap.data() as UpdateInfo;
          setUpdateInfo(upd);
          const seenId = getLocalKV<string>('dismissed_release_id', '');
          if (upd.releaseId && upd.releaseId !== seenId) {
            setShowUpdateModal(true);
          }
        }

        const bankSnap = await getDoc(doc(db, 'app_meta', 'questions_bank'));
        if (bankSnap.exists()) {
          const meta = bankSnap.data() as ExternalQuestionsBankMeta;
          setExternalBankMeta(meta);
          void setOfflineKV('ext_bank_meta', meta);
          void syncExternalBankIfNeeded(meta);
        }

        // 3. Bounded reads for core collections
        const [lbSnap, libSnap, liveSnap, adSnap, stSnap, qSnap] = await Promise.all([
          getDocs(query(collection(db, 'leaderboard'), orderBy('points', 'desc'), limit(10))),
          getDocs(query(collection(db, 'library_items'), limit(50))),
          getDocs(query(collection(db, 'live_board_items'), limit(20))),
          getDocs(query(collection(db, 'ad_board_items'), limit(20))),
          getDocs(query(collection(db, 'store_usernames'), limit(40))),
          getDocs(
            adminFlag
              ? query(collection(db, 'questions'), limit(200))
              : query(collection(db, 'questions'), where('status', '==', 'approved'), limit(150))
          ),
        ]);

        if (!lbSnap.empty) {
          setLeaderboard(lbSnap.docs.map((d) => d.data() as typeof leaderboard[number]));
        }
        if (!libSnap.empty) {
          setLibraryItems(libSnap.docs.map((d) => ({ ...(d.data() as LibraryItem), id: d.id })));
        }
        if (!liveSnap.empty) {
          setLiveBoard(liveSnap.docs.map((d) => ({ ...(d.data() as LiveBoardItem), id: d.id })));
        }
        if (!adSnap.empty) {
          setAdBoard(adSnap.docs.map((d) => ({ ...(d.data() as AdBoardItem), id: d.id })));
        }
        if (!stSnap.empty) {
          setStoreUsernames(stSnap.docs.map((d) => ({ ...(d.data() as StoreUsername), id: d.id })));
        }
        if (!qSnap.empty) {
          setFirestoreQuestions(qSnap.docs.map((d) => ({ ...(d.data() as QuestionItem), id: d.id })));
        }

        // My rating
        const myRatSnap = await getDoc(doc(db, 'app_ratings', uid));
        if (myRatSnap.exists()) setMyRating(myRatSnap.data() as AppRating);

        // My change requests
        const [uReqSnap, nReqSnap] = await Promise.all([
          getDocs(
            adminFlag
              ? query(collection(db, 'username_requests'), limit(50))
              : query(collection(db, 'username_requests'), where('userId', '==', uid), limit(20))
          ),
          getDocs(
            adminFlag
              ? query(collection(db, 'display_name_requests'), limit(50))
              : query(collection(db, 'display_name_requests'), where('userId', '==', uid), limit(20))
          ),
        ]);
        setUsernameRequests(uReqSnap.docs.map((d) => ({ ...(d.data() as UsernameRequest), id: d.id })));
        setNameRequests(nReqSnap.docs.map((d) => ({ ...(d.data() as DisplayNameRequest), id: d.id })));

        // Admin-only collections
        if (adminFlag) {
          const [usersSnap, ratSnap] = await Promise.all([
            getDocs(query(collection(db, 'users'), limit(100))),
            getDocs(query(collection(db, 'app_ratings'), limit(100))),
          ]);
          setAllUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
          setRatings(ratSnap.docs.map((d) => d.data() as AppRating));
        }

        // Flush pending offline queue silently
        const queue = await readSyncQueue();
        for (const action of queue) {
          try {
            if (action.type === 'answer') {
              const p = action.payload as { qId: string; isCorrect: boolean; pts: number };
              await setDoc(doc(db, 'users', uid, 'answered', p.qId), {
                questionKey: p.qId,
                isCorrect: p.isCorrect,
                pointsEarned: p.pts,
                answeredAt: new Date().toISOString(),
              });
            }
            await removeSyncAction(action.id);
          } catch {
            // Keep in queue for next retry
          }
        }
      } catch (err) {
        if (isQuotaError(err)) {
          setQuotaAlert(true);
        }
        // Fallback silently to cached local profile for students
        const cached = getLocalKV<UserProfile | null>(`profile_${uid}`, null);
        if (cached && !profile) setProfile(cached);
        if (adminFlag) {
          handleFirestoreError(err, OperationType.GET, 'bootstrap', true);
        }
      }
    },
    [syncExternalBankIfNeeded]
  );

  useEffect(() => {
    if (!authReady || !fbUser) return;
    void loadPlatformData(fbUser, isAdmin);
  }, [authReady, fbUser, isAdmin, loadPlatformData]);

  // Live listener for challenge rooms ONLY when on challenge tab
  useEffect(() => {
    if (!authReady || !fbUser || tab !== 'challenge') return;
    const q = query(collection(db, 'match_rooms'), limit(25));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMatchRooms(snap.docs.map((d) => ({ ...(d.data() as MatchRoom), id: d.id })));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'match_rooms', true);
      }
    );
    return unsub;
  }, [authReady, fbUser, tab]);

  // Track active study duration and sync periodically
  useEffect(() => {
    if (!profile) return;
    const timer = setInterval(() => {
      studySecondsRef.current += 30;
    }, 30000);
    return () => clearInterval(timer);
  }, [profile?.uid]);

  // Combine starter + Firestore + external cached questions
  const allQuestions = useMemo(() => {
    const map = new Map<string, QuestionItem>();
    for (const q of STARTER_QUESTIONS) map.set(q.id, q);
    for (const q of externalQuestions) map.set(q.id, q);
    for (const q of firestoreQuestions) map.set(q.id, q);
    return Array.from(map.values());
  }, [externalQuestions, firestoreQuestions]);

  const questionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of allQuestions) {
      if (q.status !== 'approved') continue;
      counts[q.subjectId] = (counts[q.subjectId] || 0) + 1;
      if (q.chapter === 'مراجعة عامة / وزاريات' && q.subjectId !== 'ministerial') {
        counts.ministerial = (counts.ministerial || 0) + 1;
      }
    }
    return counts;
  }, [allQuestions]);

  const ministerialGuidesCount = useMemo(
    () =>
      libraryItems.filter(
        (l) => l.subjectId === 'ministerial' || l.fileType === 'ministerial'
      ).length,
    [libraryItems]
  );

  // Handlers
  const handleGoogleLogin = async () => {
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setLoginError(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.'
          : 'تعذر تسجيل الدخول عبر Google. حاول مرة أخرى.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedSubject(null);
    setTab('home');
  };

  const persistProfilePatch = async (patch: Partial<UserProfile>) => {
    if (!profile) return;
    const next = { ...profile, ...patch, lastActiveAt: new Date().toISOString() };
    setProfile(next);
    void setOfflineKV(`profile_${profile.uid}`, next);
    try {
      await updateDoc(doc(db, 'users', profile.uid), { ...patch, lastActiveAt: next.lastActiveAt });
      if (patch.points !== undefined || patch.correctCount !== undefined || patch.streak !== undefined) {
        await setDoc(
          doc(db, 'leaderboard', profile.uid),
          {
            uid: next.uid,
            displayName: next.displayName,
            username: next.username,
            photoURL: next.photoURL || '',
            points: next.points,
            correctCount: next.correctCount,
            streak: next.streak,
          },
          { merge: true }
        );
      }
    } catch (err) {
      if (isQuotaError(err)) setQuotaAlert(true);
    }
  };

  const handleAnswerQuestion = async (q: QuestionItem, isCorrect: boolean) => {
    if (!profile) return;
    if (q.id in answeredMap) return;

    const pts = isCorrect ? q.points || config.defaultOfficialPoints : 0;
    if (isCorrect) playSuccessChime();
    else playWrongTone();

    setAnsweredMap((prev) => ({ ...prev, [q.id]: isCorrect }));
    saveAnsweredKeyLocal(profile.uid, q.id, isCorrect);

    await persistProfilePatch({
      points: profile.points + pts,
      correctCount: profile.correctCount + (isCorrect ? 1 : 0),
      wrongCount: profile.wrongCount + (isCorrect ? 0 : 1),
      studySeconds: profile.studySeconds + studySecondsRef.current,
    });
    studySecondsRef.current = 0;

    try {
      await setDoc(doc(db, 'users', profile.uid, 'answered', q.id), {
        questionKey: q.id,
        isCorrect,
        pointsEarned: pts,
        answeredAt: new Date().toISOString(),
      });
    } catch {
      await enqueueSyncAction({
        id: `ans_${q.id}_${Date.now()}`,
        type: 'answer',
        payload: { qId: q.id, isCorrect, pts },
        createdAt: Date.now(),
      });
    }

    if (isCorrect) showToast(`إجابة صحيحة! +${pts} نقطة`);
  };

  const handleOpenMysteryBox = async () => {
    if (!profile) return { message: '', points: 0 };
    const min = Math.max(1, config.mysteryBoxMinPoints || 5);
    const max = Math.max(min, config.mysteryBoxMaxPoints || 35);
    const earned = Math.floor(Math.random() * (max - min + 1)) + min;
    const wonGift = config.allowGiftUsername && Math.random() < 0.12;
    const giftHandle = wonGift ? generateTwoCharGift() : undefined;
    const nextOwned = giftHandle
      ? Array.from(new Set([...(profile.ownedUsernames || []), giftHandle]))
      : profile.ownedUsernames || [];

    await persistProfilePatch({
      points: profile.points + earned,
      ownedUsernames: nextOwned,
      lastMysteryBoxAt: new Date().toISOString(),
    });
    playSuccessChime();
    setCelebrating(true);
    return {
      points: earned,
      giftHandle,
      message: giftHandle
        ? `مبروك! ربحت ${earned} نقطة + اليوزر الحصري @${giftHandle}`
        : `مبروك! ربحت ${earned} نقطة من صندوق الدكان`,
    };
  };

  const handlePurchaseLibraryItem = async (item: LibraryItem) => {
    if (!profile) return;
    if (profile.points < item.price) {
      showToast('رصيد النقاط غير كافٍ');
      return;
    }
    const nextIds = Array.from(new Set([...(profile.purchasedLibraryIds || []), item.id]));
    await persistProfilePatch({
      points: profile.points - item.price,
      purchasedLibraryIds: nextIds,
    });
    playSuccessChime();
    showToast(`تم فتح «${item.title}» بنجاح`);
  };

  const handleBuyUsername = async (item: StoreUsername) => {
    if (!profile || !item.available) return;
    if (profile.points < item.price) {
      showToast('رصيد النقاط غير كافٍ');
      return;
    }
    try {
      await updateDoc(doc(db, 'store_usernames', item.id), {
        available: false,
        ownerUid: profile.uid,
      });
    } catch {
      // Proceed locally if offline
    }
    setStoreUsernames((prev) =>
      prev.map((u) => (u.id === item.id ? { ...u, available: false, ownerUid: profile.uid } : u))
    );
    await persistProfilePatch({
      points: profile.points - item.price,
      ownedUsernames: Array.from(new Set([...(profile.ownedUsernames || []), item.handle])),
    });
    playSuccessChime();
    setCelebrating(true);
    showToast(`مبروك! أصبحت تملك اليوزر @${item.handle}`);
  };

  // Render splash first
  if (showSplash) {
    return <SplashStorefront onEntered={() => setShowSplash(false)} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FA] dark:bg-[#000000]">
        <DukanLogo size="lg" className="animate-pulse" />
      </div>
    );
  }

  if (!fbUser || !profile) {
    return <LoginView onGoogleLogin={handleGoogleLogin} errorMsg={loginError} />;
  }

  if (profile.isBanned && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FA] dark:bg-[#000000] p-6 text-center">
        <div className="max-w-md rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#E85151]/40 p-8 space-y-4">
          <DukanLogo size="md" className="mx-auto" />
          <h2 className="font-display font-bold text-xl text-[#E85151]">تم تقييد هذا الحساب</h2>
          <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2]">
            تم حظر حسابك مؤقتاً من قبل الإدارة. يمكنك تسجيل الخروج والتواصل مع الدعم.
          </p>
          <button
            onClick={handleSignOut}
            className="w-full rounded-[10px] bg-[#E85151] text-white font-display font-bold py-2.5"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  if (config.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FA] dark:bg-[#000000] p-6 text-center">
        <div className="max-w-md rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-8 space-y-4">
          <DukanLogo size="lg" className="mx-auto" />
          <h2 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
            وضع الصيانة
          </h2>
          <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
            {config.maintenanceMessage}
          </p>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }>; visible: boolean }> = (
    [
      { id: 'home' as MainTab, label: 'الرئيسية', icon: Home, visible: true },
      { id: 'library' as MainTab, label: 'المكتبة', icon: BookOpen, visible: config.showLibraryTab },
      { id: 'quiz' as MainTab, label: 'الأسئلة', icon: Sparkles, visible: config.showQuizTab },
      { id: 'challenge' as MainTab, label: 'التحدي', icon: Swords, visible: config.showChallengeTab },
      { id: 'store' as MainTab, label: 'المتجر', icon: ShoppingBag, visible: config.showStoreTab },
    ]
  ).filter((n) => n.visible);

  return (
    <div className="min-h-screen bg-[#F4F8FA] dark:bg-[#000000] text-[#111D24] dark:text-[#F4F9FB] flex flex-col">
      {/* Admin-only Quota Warning Banner */}
      {isAdmin && quotaAlert && (
        <div className="bg-[#3B1212] border-b border-[#E85151]/50 text-[#FFE4E4] px-4 py-2 text-xs font-display font-bold flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#E85151]" />
          <span>تنبيه للأدمن فقط: تم استهلاك الحصة اليومية لقاعدة البيانات — المنصة تعمل محلياً للطلاب دون أخطاء.</span>
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0C1419]/90 backdrop-blur-md border-b border-[#CBDCE3] dark:border-[#1E323D]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              setSelectedSubject(null);
              setTab('home');
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <DukanLogo size="sm" showBadgeText={false} />
            <span className="font-display font-bold text-base sm:text-lg text-[#111D24] dark:text-[#F4F9FB] whitespace-nowrap">
              دكان الثالث متوسط
            </span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {config.showPointsBadge && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-display font-bold text-[#FFB820] bg-[#FFF3D1] dark:bg-[#3A2900] px-3 py-1.5 rounded-[10px] tabular-nums">
                <Trophy className="w-3.5 h-3.5" />
                <span>{profile.points}</span>
              </div>
            )}
            {config.showStreakBadge && (
              <div className="hidden sm:flex items-center gap-1 text-xs font-display font-bold text-[#009DB0] dark:text-[#00D4E8] bg-[#D6F7FB] dark:bg-[#043038] px-3 py-1.5 rounded-[10px] tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                <span>{profile.streak}</span>
              </div>
            )}
            <div className="hidden md:block">
              <PWAInstallButton compact />
            </div>
            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label="تبديل المظهر"
              className="w-10 h-10 rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] flex items-center justify-center hover:text-[#00D4E8] transition"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#FFD452]" /> : <Moon className="w-4 h-4 text-[#111D24]" />}
            </button>
            <button
              onClick={() => {
                setSelectedSubject(null);
                setTab('profile');
              }}
              aria-label="الملف الشخصي"
              className={`w-10 h-10 rounded-full overflow-hidden border-2 transition shrink-0 flex items-center justify-center bg-[#132028] ${
                tab === 'profile' ? 'border-[#00D4E8]' : 'border-[#CBDCE3] dark:border-[#1E323D]'
              }`}
            >
              {profile.photoURL ? (
                <img src={profile.photoURL} alt={profile.displayName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-4 h-4 text-[#00D4E8]" />
              )}
            </button>
          </div>
        </div>

        {/* Announcement Ticker */}
        {config.tickerText && (
          <div className="bg-[#132028] text-[#D6F7FB] text-xs py-1.5 overflow-hidden border-t border-[#233946]">
            <div className="animate-marquee-rtl font-display font-medium px-4">
              {config.tickerText}
            </div>
          </div>
        )}
      </header>

      {/* Main Layout with Desktop RTL Sidebar */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        {/* Desktop Navigation Rail */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-l border-[#CBDCE3] dark:border-[#1E323D] bg-white/60 dark:bg-[#0C1419]/60 p-4 gap-1.5 sticky top-[96px] h-[calc(100vh-96px)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id && !selectedSubject;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedSubject(null);
                  setTab(item.id);
                }}
                className={`flex items-center gap-3 rounded-[12px] px-4 py-3 text-sm font-display font-bold transition ${
                  active
                    ? 'bg-[#00D4E8] text-[#111D24]'
                    : 'text-[#4D6472] dark:text-[#9EB5C2] hover:bg-[#E8F1F4] dark:hover:bg-[#132028]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="h-px bg-[#CBDCE3]/60 dark:bg-[#1E323D] my-2" />

          <button
            onClick={() => {
              setSelectedSubject(null);
              setTab('profile');
            }}
            className={`flex items-center gap-3 rounded-[12px] px-4 py-3 text-sm font-display font-bold transition ${
              tab === 'profile'
                ? 'bg-[#00D4E8] text-[#111D24]'
                : 'text-[#4D6472] dark:text-[#9EB5C2] hover:bg-[#E8F1F4] dark:hover:bg-[#132028]'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span>الملف الشخصي</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setSelectedSubject(null);
                setTab('admin');
              }}
              className={`flex items-center gap-3 rounded-[12px] px-4 py-3 text-sm font-display font-bold transition ${
                tab === 'admin'
                  ? 'bg-[#FFB820] text-[#111D24]'
                  : 'text-[#FFD452] bg-[#132028] hover:bg-[#182A35]'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span>لوحة الأدمن</span>
            </button>
          )}
        </aside>

        {/* Content Viewport */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-10">
          {selectedSubject ? (
            <SubjectSection
              subject={selectedSubject}
              questions={allQuestions}
              libraryItems={libraryItems}
              answeredMap={answeredMap}
              purchasedIds={profile.purchasedLibraryIds || []}
              config={config}
              onBack={() => setSelectedSubject(null)}
              onAnswerQuestion={handleAnswerQuestion}
              onOpenLibraryItem={(item) => {
                setSelectedSubject(null);
                setTab('library');
                showToast(`افتح «${item.title}» من المكتبة`);
              }}
              onPurchaseLibraryItem={handlePurchaseLibraryItem}
            />
          ) : tab === 'home' ? (
            <HomeTab
              profile={profile}
              isAdmin={isAdmin}
              config={config}
              adBoard={adBoard}
              liveBoard={liveBoard}
              leaderboard={leaderboard}
              questionCounts={questionCounts}
              ministerialGuidesCount={ministerialGuidesCount}
              onSelectSubject={(s) => setSelectedSubject(s)}
              onOpenAdmin={() => setTab('admin')}
              onOpenMysteryBox={handleOpenMysteryBox}
              onAnswerLiveItem={(item, isCorrect) => {
                if (isCorrect) {
                  playSuccessChime();
                  void persistProfilePatch({ points: profile.points + (item.points || 2) });
                  showToast(`أحسنت! +${item.points || 2} نقطة`);
                } else {
                  playWrongTone();
                }
              }}
            />
          ) : tab === 'library' ? (
            <LibraryTab
              items={libraryItems}
              purchasedIds={profile.purchasedLibraryIds || []}
              config={config}
              userPoints={profile.points}
              onPurchaseItem={handlePurchaseLibraryItem}
            />
          ) : tab === 'quiz' ? (
            <QuizTab
              questions={allQuestions}
              answeredMap={answeredMap}
              config={config}
              onAnswerQuestion={handleAnswerQuestion}
              onSubmitMarketQuestion={async (q) => {
                const id = `mkt_${Date.now()}`;
                const full: QuestionItem = {
                  ...q,
                  id,
                  source: 'market',
                  status: 'pending',
                  authorId: profile.uid,
                  authorName: profile.displayName,
                  points: config.defaultMarketPoints || 2,
                  createdAt: new Date().toISOString(),
                };
                try {
                  await setDoc(doc(db, 'questions', id), full);
                } catch {
                  // Ignore if offline
                }
                setFirestoreQuestions((prev) => [full, ...prev]);
                showToast('تم إرسال السؤال لمراجعة الأدمن');
              }}
            />
          ) : tab === 'challenge' ? (
            <ChallengeTab
              profile={profile}
              rooms={matchRooms}
              questions={allQuestions}
              onCreateRoom={async (subjectId, mode, targetUsername) => {
                const id = `room_${Date.now()}`;
                const room: MatchRoom = {
                  id,
                  subjectId,
                  mode,
                  targetUsername,
                  hostUid: profile.uid,
                  hostName: profile.displayName,
                  hostUsername: profile.username,
                  hostScore: 0,
                  guestScore: 0,
                  status: 'waiting',
                  currentIndex: 0,
                  createdAt: new Date().toISOString(),
                };
                try {
                  await setDoc(doc(db, 'match_rooms', id), room);
                } catch {
                  // Offline local room
                }
                setMatchRooms((prev) => [room, ...prev]);
                return room;
              }}
              onJoinRoom={async (room) => {
                const patch = {
                  status: 'active' as const,
                  guestUid: profile.uid,
                  guestName: profile.displayName,
                  guestUsername: profile.username,
                };
                try {
                  await updateDoc(doc(db, 'match_rooms', room.id), patch);
                } catch {
                  // Ignore
                }
              }}
              onUpdateRoom={async (roomId, patch) => {
                setMatchRooms((prev) =>
                  prev.map((r) => (r.id === roomId ? { ...r, ...patch } : r))
                );
                try {
                  await updateDoc(doc(db, 'match_rooms', roomId), patch);
                } catch {
                  // Ignore
                }
              }}
              onCelebrate={() => setCelebrating(true)}
              onAddPoints={(pts) => {
                void persistProfilePatch({ points: profile.points + pts });
              }}
            />
          ) : tab === 'store' ? (
            <StoreTab
              profile={profile}
              usernames={storeUsernames}
              paidLibraryItems={libraryItems.filter((l) => l.price > 0)}
              onBuyUsername={handleBuyUsername}
              onPurchaseLibraryItem={handlePurchaseLibraryItem}
            />
          ) : tab === 'profile' ? (
            <ProfileTab
              profile={profile}
              privateInfo={privateInfo}
              isAdmin={isAdmin}
              config={config}
              myUsernameRequests={usernameRequests.filter((r) => r.userId === profile.uid)}
              myNameRequests={nameRequests.filter((r) => r.userId === profile.uid)}
              myRating={myRating}
              onUpdatePrefs={async (prefs) => {
                const next: UserPrivateInfo = {
                  uid: profile.uid,
                  email: fbUser.email || '',
                  notificationEnabled: privateInfo?.notificationEnabled ?? true,
                  soundEnabled: privateInfo?.soundEnabled ?? true,
                  notifIntervalHours: privateInfo?.notifIntervalHours ?? 3,
                  notifStartHour: privateInfo?.notifStartHour ?? 9,
                  notifEndHour: privateInfo?.notifEndHour ?? 22,
                  ...prefs,
                };
                setPrivateInfo(next);
                try {
                  await setDoc(doc(db, 'users', profile.uid, 'private', 'info'), next, { merge: true });
                } catch {
                  // Offline
                }
              }}
              onRequestUsername={async (requestedUsername) => {
                const id = `ureq_${Date.now()}`;
                const reqObj: UsernameRequest = {
                  id,
                  userId: profile.uid,
                  currentUsername: profile.username,
                  requestedUsername,
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                };
                try {
                  await setDoc(doc(db, 'username_requests', id), reqObj);
                } catch {
                  // Offline
                }
                setUsernameRequests((p) => [reqObj, ...p]);
              }}
              onRequestDisplayName={async (requestedName) => {
                const id = `nreq_${Date.now()}`;
                const reqObj: DisplayNameRequest = {
                  id,
                  userId: profile.uid,
                  currentName: profile.displayName,
                  requestedName,
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                };
                try {
                  await setDoc(doc(db, 'display_name_requests', id), reqObj);
                } catch {
                  // Offline
                }
                setNameRequests((p) => [reqObj, ...p]);
              }}
              onSubmitRating={async (stars, comment) => {
                const ratingObj: AppRating = {
                  userId: profile.uid,
                  displayName: profile.displayName,
                  username: profile.username,
                  stars,
                  comment: comment.trim(),
                  createdAt: new Date().toISOString(),
                };
                setMyRating(ratingObj);
                try {
                  await setDoc(doc(db, 'app_ratings', profile.uid), ratingObj);
                } catch {
                  // Ignore
                }
                showToast('شكراً لتقييمك!');
              }}
              onOpenAdmin={() => setTab('admin')}
              onSignOut={handleSignOut}
            />
          ) : tab === 'admin' && isAdmin ? (
            <AdminDashboard
              config={config}
              externalBankMeta={externalBankMeta}
              allUsers={allUsers.length > 0 ? allUsers : [profile]}
              questions={allQuestions}
              libraryItems={libraryItems}
              storeUsernames={storeUsernames}
              usernameRequests={usernameRequests}
              nameRequests={nameRequests}
              liveBoard={liveBoard}
              adBoard={adBoard}
              ratings={ratings}
              updateInfo={updateInfo}
              onBack={() => setTab('home')}
              onSaveConfig={async (next) => {
                setConfig(next);
                void setOfflineKV('app_config', next);
                await setDoc(doc(db, 'app_meta', 'app_config'), { ...next, docType: 'app_config', updatedAt: new Date().toISOString() });
              }}
              onSaveExternalBank={async (meta, notify) => {
                setExternalBankMeta(meta);
                void setOfflineKV('ext_bank_meta', meta);
                await setDoc(doc(db, 'app_meta', 'questions_bank'), meta);
                await setDoc(doc(db, 'app_meta', 'questions_sync'), { version: meta.version, updatedAt: meta.updatedAt });
                const cached = await loadCachedExternalQuestions();
                setExternalQuestions(cached);
                if (notify) {
                  await setDoc(doc(db, 'notifications', `notif_${Date.now()}`), {
                    title: 'تحديث بنك الأسئلة',
                    body: `تم إضافة وتحديث ${meta.totalCount} سؤال جديد في ${meta.label}`,
                    targetUid: 'all',
                    createdAt: new Date().toISOString(),
                  });
                }
              }}
              onPublishQuestions={async (items) => {
                const batch = writeBatch(db);
                for (const item of items) {
                  batch.set(doc(db, 'questions', item.id), item);
                }
                await batch.commit();
                setFirestoreQuestions((prev) => [...items, ...prev]);
              }}
              onModerateQuestion={async (qId, status) => {
                await updateDoc(doc(db, 'questions', qId), { status });
                setFirestoreQuestions((prev) => prev.map((q) => (q.id === qId ? { ...q, status } : q)));
              }}
              onModerateUsernameReq={async (reqObj, approved, note) => {
                await updateDoc(doc(db, 'username_requests', reqObj.id), {
                  status: approved ? 'approved' : 'rejected',
                  adminNote: note || '',
                });
                if (approved) {
                  await updateDoc(doc(db, 'users', reqObj.userId), { username: reqObj.requestedUsername });
                }
                setUsernameRequests((p) => p.map((r) => (r.id === reqObj.id ? { ...r, status: approved ? 'approved' : 'rejected', adminNote: note } : r)));
              }}
              onModerateNameReq={async (reqObj, approved, note) => {
                await updateDoc(doc(db, 'display_name_requests', reqObj.id), {
                  status: approved ? 'approved' : 'rejected',
                  adminNote: note || '',
                });
                if (approved) {
                  await updateDoc(doc(db, 'users', reqObj.userId), { displayName: reqObj.requestedName });
                }
                setNameRequests((p) => p.map((r) => (r.id === reqObj.id ? { ...r, status: approved ? 'approved' : 'rejected', adminNote: note } : r)));
              }}
              onBroadcastNotif={async (title, body, targetUsername) => {
                const id = `notif_${Date.now()}`;
                await setDoc(doc(db, 'notifications', id), {
                  title,
                  body,
                  targetUid: targetUsername ? targetUsername : 'all',
                  targetUsername: targetUsername || '',
                  createdAt: new Date().toISOString(),
                });
              }}
              onSaveLibraryItem={async (item) => {
                await setDoc(doc(db, 'library_items', item.id), item);
                setLibraryItems((p) => [item, ...p]);
              }}
              onDeleteLibraryItem={async (id) => {
                await deleteDoc(doc(db, 'library_items', id));
                setLibraryItems((p) => p.filter((i) => i.id !== id));
              }}
              onSaveStoreUsername={async (item) => {
                await setDoc(doc(db, 'store_usernames', item.id), item);
                setStoreUsernames((p) => [item, ...p.filter((x) => x.id !== item.id)]);
              }}
              onDeleteStoreUsername={async (id) => {
                await deleteDoc(doc(db, 'store_usernames', id));
                setStoreUsernames((p) => p.filter((i) => i.id !== id));
              }}
              onUpdateUserAdmin={async (uid, patch) => {
                await updateDoc(doc(db, 'users', uid), patch);
                setAllUsers((p) => p.map((u) => (u.uid === uid ? { ...u, ...patch } : u)));
              }}
              onBulkGrantPoints={async (pts) => {
                const batch = writeBatch(db);
                for (const u of allUsers) {
                  batch.update(doc(db, 'users', u.uid), { points: (u.points || 0) + pts });
                }
                await batch.commit();
                setAllUsers((p) => p.map((u) => ({ ...u, points: (u.points || 0) + pts })));
              }}
              onUnifyQuestionPoints={async (pts) => {
                const batch = writeBatch(db);
                for (const q of firestoreQuestions.slice(0, 400)) {
                  batch.update(doc(db, 'questions', q.id), { points: pts });
                }
                await batch.commit();
                setFirestoreQuestions((p) => p.map((q) => ({ ...q, points: pts })));
              }}
              onSaveLiveBoardItem={async (item) => {
                await setDoc(doc(db, 'live_board_items', item.id), item);
                setLiveBoard((p) => [item, ...p]);
              }}
              onDeleteLiveBoardItem={async (id) => {
                await deleteDoc(doc(db, 'live_board_items', id));
                setLiveBoard((p) => p.filter((i) => i.id !== id));
              }}
              onSaveAdBoardItem={async (item) => {
                await setDoc(doc(db, 'ad_board_items', item.id), item);
                setAdBoard((p) => [item, ...p]);
              }}
              onDeleteAdBoardItem={async (id) => {
                await deleteDoc(doc(db, 'ad_board_items', id));
                setAdBoard((p) => p.filter((i) => i.id !== id));
              }}
              onPublishUpdate={async (info) => {
                await setDoc(doc(db, 'app_meta', 'update_info'), info);
                setUpdateInfo(info);
              }}
            />
          ) : null}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0C1419]/95 backdrop-blur-md border-t border-[#CBDCE3] dark:border-[#1E323D] pb-safe">
        <div
          className="grid items-center h-16"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id && !selectedSubject;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedSubject(null);
                  setTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 transition ${
                  active ? 'text-[#009DB0] dark:text-[#00D4E8]' : 'text-[#4D6472] dark:text-[#9EB5C2]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-display font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[115] rounded-[12px] bg-[#132028] border border-[#00D4E8]/60 text-white px-5 py-2.5 text-xs sm:text-sm font-display font-bold shadow-2xl">
          {toast}
        </div>
      )}

      {/* Non-forced Update Modal */}
      {showUpdateModal && updateInfo && (
        <UpdateBannerModal
          updateInfo={updateInfo}
          onDismiss={() => {
            setShowUpdateModal(false);
            void setOfflineKV('dismissed_release_id', updateInfo.releaseId);
          }}
          onRunInternalSync={async () => {
            await loadPlatformData(fbUser, isAdmin);
            void setOfflineKV('dismissed_release_id', updateInfo.releaseId);
          }}
        />
      )}

      <CelebrationOverlay active={celebrating} onDone={() => setCelebrating(false)} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
