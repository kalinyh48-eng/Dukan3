import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Flame,
  Gift,
  Shield,
  Sparkles,
  Trophy,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type {
  AdBoardItem,
  AppConfig,
  LeaderboardEntry,
  LiveBoardItem,
  SubjectId,
  SubjectInfo,
  UserProfile,
} from '../types';
import { BRAND_IMAGES, MINISTERIAL_SUBJECT, SUBJECTS } from '../lib/constants';
import { SubjectIcon } from './BrandUI';

interface HomeTabProps {
  profile: UserProfile;
  isAdmin: boolean;
  config: AppConfig;
  adBoard: AdBoardItem[];
  liveBoard: LiveBoardItem[];
  leaderboard: LeaderboardEntry[];
  questionCounts: Record<string, number>;
  ministerialGuidesCount: number;
  onSelectSubject: (subject: SubjectInfo) => void;
  onOpenAdmin: () => void;
  onOpenMysteryBox: () => Promise<{ message: string; giftHandle?: string; points: number }>;
  onAnswerLiveItem: (item: LiveBoardItem, isCorrect: boolean) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  profile,
  isAdmin,
  config,
  adBoard,
  liveBoard,
  leaderboard,
  questionCounts,
  ministerialGuidesCount,
  onSelectSubject,
  onOpenAdmin,
  onOpenMysteryBox,
  onAnswerLiveItem,
}) => {
  const [liveIdx, setLiveIdx] = useState(0);
  const [adIdx, setAdIdx] = useState(0);
  const [livePicked, setLivePicked] = useState<Record<string, number>>({});
  const [boxResult, setBoxResult] = useState<{ message: string; giftHandle?: string; points: number } | null>(null);
  const [boxBusy, setBoxBusy] = useState(false);
  const [cooldownText, setCooldownText] = useState<string | null>(null);

  const activeAds = adBoard.filter((a) => a.active).sort((a, b) => a.order - b.order);
  const activeLive = liveBoard.filter((l) => l.active).sort((a, b) => a.order - b.order);

  useEffect(() => {
    const compute = () => {
      if (!profile.lastMysteryBoxAt) {
        setCooldownText(null);
        return;
      }
      const last = new Date(profile.lastMysteryBoxAt).getTime();
      const waitMs = (config.mysteryBoxCooldownHours || 24) * 3600 * 1000;
      const diff = last + waitMs - Date.now();
      if (diff <= 0) {
        setCooldownText(null);
      } else {
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        setCooldownText(`${hrs} س ${mins} د`);
      }
    };
    compute();
    const timer = setInterval(compute, 60000);
    return () => clearInterval(timer);
  }, [profile.lastMysteryBoxAt, config.mysteryBoxCooldownHours]);

  const handleBoxClick = async () => {
    if (boxBusy || cooldownText) return;
    setBoxBusy(true);
    try {
      const res = await onOpenMysteryBox();
      setBoxResult(res);
    } finally {
      setBoxBusy(false);
    }
  };

  const currentLive = activeLive[liveIdx % Math.max(activeLive.length, 1)];
  const currentAd = activeAds[adIdx % Math.max(activeAds.length, 1)];
  const top3 = leaderboard.slice(0, 3);

  const aspectCls = (ratio: AdBoardItem['aspectRatio']) => {
    switch (ratio) {
      case '16:9':
        return 'aspect-video';
      case '4:3':
        return 'aspect-[4/3]';
      case '1:1':
        return 'aspect-square max-w-md mx-auto';
      case '9:16':
        return 'aspect-[9/16] max-w-xs mx-auto';
      default:
        return '';
    }
  };

  const ministerialQCount = (questionCounts.ministerial || 0);

  return (
    <div className="space-y-7 pb-8">
      {/* 1. Hero Welcome Banner */}
      {config.showHeroBanner && (
        <section className="relative rounded-[28px] overflow-hidden bg-[#132028] border border-[#233946] text-[#F4F9FB] min-h-[210px] flex items-center">
          <img
            src={BRAND_IMAGES.hero}
            alt="ركن الدراسة"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-left opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#132028] via-[#132028]/90 to-[#132028]/35" />

          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs sm:text-sm font-display font-bold text-[#00D4E8]" dir="ltr">
                @{profile.username}
              </p>
              <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl leading-snug text-white">
                أهلاً بك، {profile.displayName}
              </h1>
              <p className="mt-2 text-sm text-[#CBDCE3] leading-relaxed">
                {config.heroTitle} — {config.heroSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-[16px] bg-[#0C1419]/80 border border-[#233946] px-4 py-3 text-center backdrop-blur-sm">
                <p className="text-[11px] text-[#9EB5C2]">النقاط</p>
                <p className="font-display font-bold text-xl text-[#FFB820] tabular-nums mt-0.5">
                  {profile.points}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#0C1419]/80 border border-[#233946] px-4 py-3 text-center backdrop-blur-sm">
                <p className="text-[11px] text-[#9EB5C2]">الصحيحة</p>
                <p className="font-display font-bold text-xl text-[#42B84A] tabular-nums mt-0.5">
                  {profile.correctCount}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#0C1419]/80 border border-[#233946] px-4 py-3 text-center backdrop-blur-sm">
                <p className="text-[11px] text-[#9EB5C2]">السلسلة</p>
                <p className="font-display font-bold text-xl text-[#00D4E8] tabular-nums mt-0.5 flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4" />
                  <span>{profile.streak}</span>
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. Quick Admin Shortcut (Admin Only) */}
      {isAdmin && (
        <button
          onClick={onOpenAdmin}
          className="w-full rounded-[18px] bg-[#132028] border border-[#FFB820]/50 p-4 flex items-center justify-between gap-4 text-right hover:bg-[#182A35] transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[12px] bg-[#3A2900] text-[#FFD452] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm sm:text-base text-white">
                لوحة تحكم الأدمن (@A)
              </p>
              <p className="text-xs text-[#9EB5C2]">
                إدارة الأسئلة، الموافقات، المكتبة، المتجر، التحديثات، و36 إعداداً متقدماً
              </p>
            </div>
          </div>
          <span className="text-xs font-display font-bold text-[#FFD452] shrink-0">دخول</span>
        </button>
      )}

      {/* 3. Ad Board */}
      {config.showAdBoard && currentAd && (
        <section className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] overflow-hidden">
          <div className={`relative ${aspectCls(currentAd.aspectRatio)}`}>
            {currentAd.type === 'image' && currentAd.mediaUrl ? (
              <img
                src={currentAd.mediaUrl}
                alt={currentAd.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : currentAd.type === 'video' && currentAd.mediaUrl ? (
              <video
                src={currentAd.mediaUrl}
                controls
                className="w-full h-full object-cover bg-black"
              />
            ) : (
              <div className="p-6 sm:p-8 flex flex-col justify-center h-full bg-gradient-to-l from-[#D6F7FB]/50 dark:from-[#043038] to-transparent">
                <p className="text-xs font-display font-bold text-[#009DB0] dark:text-[#00D4E8] mb-1">
                  السبورة الإعلانية
                </p>
                <h2 className="font-display font-bold text-xl text-[#111D24] dark:text-[#F4F9FB]">
                  {currentAd.title}
                </h2>
                {currentAd.content && (
                  <p className="mt-2 text-sm text-[#4D6472] dark:text-[#9EB5C2] max-w-2xl leading-relaxed">
                    {currentAd.content}
                  </p>
                )}
                {currentAd.linkUrl && (
                  <a
                    href={currentAd.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 self-start rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs px-4 py-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{currentAd.type === 'file' ? 'فتح الملف' : 'زيارة الرابط'}</span>
                  </a>
                )}
              </div>
            )}
          </div>
          {activeAds.length > 1 && (
            <div className="flex items-center justify-between px-4 py-2 border-t border-[#CBDCE3]/60 dark:border-[#1E323D] text-xs">
              <button
                onClick={() => setAdIdx((i) => (i - 1 + activeAds.length) % activeAds.length)}
                className="p-1 rounded hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="tabular-nums text-[#4D6472] dark:text-[#9EB5C2]">
                {(adIdx % activeAds.length) + 1} / {activeAds.length}
              </span>
              <button
                onClick={() => setAdIdx((i) => (i + 1) % activeAds.length)}
                className="p-1 rounded hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* 4. Daily Mystery Box */}
      {config.showMysteryBox && (
        <section className="rounded-[24px] bg-gradient-to-l from-[#132028] to-[#0C1419] border border-[#FFB820]/35 p-5 sm:p-6 text-[#F4F9FB] flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src={BRAND_IMAGES.mysteryBox}
              alt="صندوق الدكان اليومي"
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-[18px] object-cover border border-[#FFB820]/40 shrink-0 animate-float-slow"
            />
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#FFD452]">
                صندوق الدكان اليومي
              </h2>
              <p className="text-xs sm:text-sm text-[#CBDCE3] mt-1">
                افتح هديتك للحصول على {config.mysteryBoxMinPoints}–{config.mysteryBoxMaxPoints} نقطة
                {config.allowGiftUsername ? ' أو فرصة ربح يوزر هدية حصري من حرفين!' : ''}
              </p>
              {boxResult && (
                <p className="mt-2 text-xs sm:text-sm font-display font-bold text-[#42B84A]">
                  {boxResult.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={boxBusy || !!cooldownText}
            onClick={handleBoxClick}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-[12px] bg-[#FFB820] hover:bg-[#FFD452] text-[#111D24] font-display font-bold text-sm px-6 py-3 shrink-0 transition disabled:opacity-60"
          >
            <Gift className="w-4 h-4" />
            <span>{cooldownText ? `المتبقي ${cooldownText}` : boxBusy ? 'جاري الفتح...' : 'افتح الصندوق'}</span>
          </button>
        </section>
      )}

      {/* 5. Eight Subjects Grid */}
      {config.showSubjectsGrid && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl text-[#111D24] dark:text-[#F4F9FB]">
            المواد الدراسية
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
            {SUBJECTS.map((subj) => {
              const count = questionCounts[subj.id as SubjectId] || 0;
              return (
                <button
                  key={subj.id}
                  onClick={() => onSelectSubject(subj)}
                  className="group text-right rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 sm:p-5 hover:border-[#00D4E8] hover:-translate-y-0.5 transition flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center transition-transform group-hover:scale-105"
                    style={{ backgroundColor: `${subj.color}22`, color: subj.color }}
                  >
                    <SubjectIcon iconKey={subj.iconKey} className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#111D24] dark:text-[#F4F9FB] leading-snug">
                      {subj.name}
                    </h3>
                    <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] mt-1 tabular-nums">
                      {count} سؤال
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. Ministerial Exams Section Card */}
      {config.showMinisterialSection && (
        <button
          onClick={() => onSelectSubject(MINISTERIAL_SUBJECT)}
          className="w-full text-right rounded-[22px] bg-gradient-to-l from-[#E85151]/15 via-white dark:via-[#0C1419] to-white dark:to-[#0C1419] border border-[#E85151]/40 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 hover:border-[#E85151] transition cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-[16px] bg-[#E85151] text-white flex items-center justify-center shrink-0">
              <SubjectIcon iconKey="clipboard-check" className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#111D24] dark:text-[#F4F9FB]">
                {config.ministerialTitle || MINISTERIAL_SUBJECT.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#4D6472] dark:text-[#9EB5C2] mt-1 tabular-nums">
                {ministerialQCount} سؤال وزاري · {ministerialGuidesCount} نسخة وملزمة وزارية
              </p>
            </div>
          </div>
          <span className="rounded-[10px] bg-[#E85151] text-white font-display font-bold text-xs px-4 py-2.5">
            تصفح الوزاريات
          </span>
        </button>
      )}

      {/* 7. Live Board + 8. Leaderboard Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 items-stretch">
        {config.showLiveBoard && currentLive && (
          <section className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-display font-bold text-[#009DB0] dark:text-[#00D4E8]">
                  <Sparkles className="w-4 h-4" />
                  <span>السبورة الحية</span>
                </div>
                <span className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                  {(liveIdx % activeLive.length) + 1} / {activeLive.length}
                </span>
              </div>

              <h3 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
                {currentLive.title}
              </h3>
              <p className="mt-2 text-sm text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
                {currentLive.body}
              </p>

              {currentLive.imageUrl && (
                <img
                  src={currentLive.imageUrl}
                  alt={currentLive.title}
                  referrerPolicy="no-referrer"
                  className="mt-3 max-h-52 rounded-[14px] object-cover border border-[#CBDCE3] dark:border-[#1E323D]"
                />
              )}

              {currentLive.kind === 'question' && currentLive.options && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentLive.options.map((opt, idx) => {
                    const picked = livePicked[currentLive.id];
                    const answered = picked !== undefined;
                    const isCorrect = idx === currentLive.correctIndex;
                    let cls =
                      'bg-[#F4F8FA] dark:bg-[#132028] border-[#CBDCE3] dark:border-[#1E323D] hover:border-[#00D4E8]';
                    if (answered) {
                      if (isCorrect) cls = 'bg-[#D9F7DB] dark:bg-[#0F3613] border-[#42B84A]';
                      else if (picked === idx) cls = 'bg-[#FFE4E4] dark:bg-[#3B1212] border-[#E85151]';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (answered) return;
                          setLivePicked((p) => ({ ...p, [currentLive.id]: idx }));
                          onAnswerLiveItem(currentLive, idx === currentLive.correctIndex);
                        }}
                        className={`rounded-[10px] border px-3 py-2.5 text-right text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition ${cls}`}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#42B84A]" />}
                        {answered && picked === idx && !isCorrect && <XCircle className="w-4 h-4 text-[#E85151]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {currentLive.id in livePicked && currentLive.explanation && (
                <p className="mt-3 text-xs text-[#4D6472] dark:text-[#9EB5C2] bg-[#E8F1F4] dark:bg-[#132028] rounded-[10px] p-3">
                  {currentLive.explanation}
                </p>
              )}
            </div>

            {activeLive.length > 1 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setLiveIdx((i) => (i + 1) % activeLive.length)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#111D24] dark:text-[#F4F9FB] font-display font-bold text-xs px-4 py-2 hover:text-[#00D4E8] transition"
                >
                  <span>الانتقال للسؤال / المنشور التالي</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* Leaderboard Podium Top 3 */}
        {config.showLeaderboard && (
          <section className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#FFB820]" />
              <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
                المتميزون
              </h2>
            </div>

            {top3.length === 0 ? (
              <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] py-6 text-center">
                اجمع النقاط لتتصدر قائمة أوائل الدكان!
              </p>
            ) : (
              <div className="space-y-3">
                {top3.map((entry, i) => {
                  const rankColors = ['#FFB820', '#9EB5C2', '#E67E22'];
                  return (
                    <div
                      key={entry.uid}
                      className="rounded-[14px] bg-[#F4F8FA] dark:bg-[#132028] border border-[#CBDCE3]/60 dark:border-[#1E323D] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-sm text-[#111D24] shrink-0"
                          style={{ backgroundColor: rankColors[i] }}
                        >
                          {i === 0 ? <Crown className="w-4 h-4" /> : `#${i + 1}`}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-[#111D24] dark:text-[#F4F9FB] truncate">
                            {entry.displayName}
                          </p>
                          <p className="text-xs text-[#009DB0] dark:text-[#00D4E8]" dir="ltr">
                            @{entry.username}
                          </p>
                        </div>
                      </div>
                      <span className="font-display font-bold text-sm tabular-nums text-[#FFB820] shrink-0">
                        {entry.points} نقطة
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
