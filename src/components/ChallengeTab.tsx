import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Crown,
  Flame,
  Swords,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { MatchRoom, QuestionItem, SubjectId, UserProfile } from '../types';
import { ALL_SUBJECTS, SUBJECT_MAP } from '../lib/constants';
import { SubjectIcon } from './BrandUI';

interface ChallengeTabProps {
  profile: UserProfile;
  rooms: MatchRoom[];
  questions: QuestionItem[];
  onCreateRoom: (subjectId: SubjectId, mode: 'random' | 'direct', targetUsername?: string) => Promise<MatchRoom>;
  onJoinRoom: (room: MatchRoom) => Promise<void>;
  onUpdateRoom: (roomId: string, patch: Partial<MatchRoom>) => Promise<void>;
  onCelebrate: () => void;
  onAddPoints: (pts: number) => void;
}

export const ChallengeTab: React.FC<ChallengeTabProps> = ({
  profile,
  rooms,
  questions,
  onCreateRoom,
  onJoinRoom,
  onUpdateRoom,
  onCelebrate,
  onAddPoints,
}) => {
  const [selectedSubj, setSelectedSubj] = useState<SubjectId>('physics');
  const [friendHandle, setFriendHandle] = useState('');
  const [activeRoom, setActiveRoom] = useState<MatchRoom | null>(null);
  const [creating, setCreating] = useState(false);
  const [duelIdx, setDuelIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [finishedWinner, setFinishedWinner] = useState<string | null>(null);

  // Sync activeRoom with live rooms list
  useEffect(() => {
    if (!activeRoom) return;
    const latest = rooms.find((r) => r.id === activeRoom.id);
    if (latest) setActiveRoom(latest);
  }, [rooms, activeRoom]);

  const duelQuestions = useMemo(() => {
    if (!activeRoom) return [];
    const pool = questions.filter(
      (q) =>
        q.status === 'approved' &&
        (q.type === 'MCQ' || q.type === 'TRUE_FALSE') &&
        q.options &&
        q.options.length > 0 &&
        (q.subjectId === activeRoom.subjectId || activeRoom.subjectId === 'ministerial')
    );
    const fallback = questions.filter(
      (q) => (q.type === 'MCQ' || q.type === 'TRUE_FALSE') && q.options && q.options.length > 0
    );
    return (pool.length >= 3 ? pool : fallback).slice(0, 5);
  }, [activeRoom, questions]);

  // Countdown timer inside active duel
  useEffect(() => {
    if (!activeRoom || activeRoom.status !== 'active' || finishedWinner !== null) return;
    if (duelIdx >= duelQuestions.length) return;
    setTimeLeft(15);
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRoom?.id, activeRoom?.status, duelIdx, duelQuestions.length, finishedWinner]);

  const waitingRooms = rooms.filter((r) => r.status === 'waiting');
  const recentRooms = rooms.filter((r) => r.status === 'finished').slice(0, 6);

  const handleStartRandom = async () => {
    setCreating(true);
    try {
      const room = await onCreateRoom(selectedSubj, 'random');
      setActiveRoom(room);
      setDuelIdx(0);
      setFinishedWinner(null);
    } finally {
      setCreating(false);
    }
  };

  const handleDirectChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = friendHandle.replace(/^@/, '').trim();
    if (!cleaned) return;
    setCreating(true);
    try {
      const room = await onCreateRoom(selectedSubj, 'direct', cleaned);
      setActiveRoom(room);
      setFriendHandle('');
      setDuelIdx(0);
      setFinishedWinner(null);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (room: MatchRoom) => {
    await onJoinRoom(room);
    setActiveRoom({
      ...room,
      status: 'active',
      guestUid: profile.uid,
      guestName: profile.displayName,
      guestUsername: profile.username,
    });
    setDuelIdx(0);
    setFinishedWinner(null);
  };

  const handleAnswerDuel = async (optionIdx: number) => {
    if (!activeRoom || pickedOpt !== null) return;
    const currentQ = duelQuestions[duelIdx];
    if (!currentQ) return;
    setPickedOpt(optionIdx);
    const isCorrect = optionIdx === currentQ.correctIndex;
    const isHost = activeRoom.hostUid === profile.uid;
    const newHostScore = activeRoom.hostScore + (isHost && isCorrect ? 10 + timeLeft : 0);
    const newGuestScore = activeRoom.guestScore + (!isHost && isCorrect ? 10 + timeLeft : 0);

    if (isCorrect) {
      onAddPoints(2);
    }

    const isLast = duelIdx + 1 >= duelQuestions.length;
    if (isLast) {
      const winnerUid =
        newHostScore >= newGuestScore ? activeRoom.hostUid : activeRoom.guestUid || activeRoom.hostUid;
      await onUpdateRoom(activeRoom.id, {
        hostScore: newHostScore,
        guestScore: newGuestScore,
        currentIndex: duelIdx + 1,
        status: 'finished',
        winnerUid,
      });
      setFinishedWinner(
        newHostScore > newGuestScore
          ? activeRoom.hostName
          : newGuestScore > newHostScore
            ? activeRoom.guestName || 'الضيف'
            : 'تعادل!'
      );
      onCelebrate();
    } else {
      await onUpdateRoom(activeRoom.id, {
        hostScore: newHostScore,
        guestScore: newGuestScore,
        currentIndex: duelIdx + 1,
      });
      setTimeout(() => {
        setPickedOpt(null);
        setDuelIdx((i) => i + 1);
      }, 900);
    }
  };

  if (activeRoom) {
    const subj = SUBJECT_MAP[activeRoom.subjectId];
    const currentQ = duelQuestions[duelIdx];

    return (
      <div className="space-y-6 pb-8">
        <div className="rounded-[22px] bg-[#132028] text-[#F4F9FB] p-5 border border-[#233946]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-display font-bold">
              <Swords className="w-5 h-5 text-[#00D4E8]" />
              <span>حلبة التحدي · {subj?.name}</span>
            </div>
            <button
              onClick={() => {
                setActiveRoom(null);
                setPickedOpt(null);
                setFinishedWinner(null);
              }}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
              aria-label="مغادرة الغرفة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
            <div className="rounded-[14px] bg-[#182A35] p-3 border border-[#00D4E8]/35">
              <p className="text-xs text-[#9EB5C2] truncate">@{activeRoom.hostUsername}</p>
              <p className="font-display font-bold text-sm truncate mt-0.5">{activeRoom.hostName}</p>
              <p className="font-display font-bold text-2xl text-[#00D4E8] tabular-nums mt-1">
                {activeRoom.hostScore}
              </p>
            </div>

            <div className="flex flex-col items-center">
              <Flame className="w-6 h-6 text-[#FFB820]" />
              {activeRoom.status === 'active' && !finishedWinner && (
                <div className="mt-1 flex items-center gap-1 text-xs font-display font-bold text-[#FFD452] tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{timeLeft}ث</span>
                </div>
              )}
            </div>

            <div className="rounded-[14px] bg-[#182A35] p-3 border border-[#FFB820]/35">
              <p className="text-xs text-[#9EB5C2] truncate">
                {activeRoom.guestUsername ? `@${activeRoom.guestUsername}` : 'بانتظار منافس'}
              </p>
              <p className="font-display font-bold text-sm truncate mt-0.5">
                {activeRoom.guestName || (activeRoom.targetUsername ? `@${activeRoom.targetUsername}` : '...')}
              </p>
              <p className="font-display font-bold text-2xl text-[#FFB820] tabular-nums mt-1">
                {activeRoom.guestScore}
              </p>
            </div>
          </div>
        </div>

        {finishedWinner ? (
          <div className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-10 text-center space-y-4">
            <Crown className="w-14 h-14 mx-auto text-[#FFB820]" />
            <h2 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
              الفائز: {finishedWinner}
            </h2>
            <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2]">
              أحسنت! تم تحديث رصيد نقاطك وسجل التحديات.
            </p>
            <button
              onClick={() => {
                setActiveRoom(null);
                setFinishedWinner(null);
              }}
              className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold px-6 py-2.5 text-sm"
            >
              العودة لغرف التحدي
            </button>
          </div>
        ) : activeRoom.status === 'waiting' ? (
          <div className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-8 text-center space-y-4">
            <Users className="w-12 h-12 mx-auto text-[#00D4E8]" />
            <h3 className="font-display font-bold text-xl text-[#111D24] dark:text-[#F4F9FB]">
              بانتظار انضمام منافس...
            </h3>
            <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2]">
              يمكن لأي طالب الانضمام من قائمة «غرف التحدي المتاحة»، أو يمكنك بدء جولة تدريبية سريعة الآن.
            </p>
            <button
              onClick={() =>
                onUpdateRoom(activeRoom.id, {
                  status: 'active',
                  guestName: 'متحدّي تدريبي',
                  guestUsername: 'BOT',
                })
              }
              className="rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm px-5 py-2.5"
            >
              بدء التحدي فوراً
            </button>
          </div>
        ) : currentQ ? (
          <div className="rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-[#4D6472] dark:text-[#9EB5C2]">
              <span>السؤال {duelIdx + 1} من {duelQuestions.length}</span>
              <span className="tabular-nums">سرعة الإجابة تمنح نقاطاً أعلى</span>
            </div>
            <p className="text-lg font-display font-bold text-[#111D24] dark:text-[#F4F9FB] leading-relaxed">
              {currentQ.prompt}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options?.map((opt, idx) => {
                let cls =
                  'bg-[#F4F8FA] dark:bg-[#132028] border-[#CBDCE3] dark:border-[#1E323D] hover:border-[#00D4E8]';
                if (pickedOpt !== null) {
                  if (idx === currentQ.correctIndex) {
                    cls = 'bg-[#D9F7DB] dark:bg-[#0F3613] border-[#42B84A]';
                  } else if (idx === pickedOpt) {
                    cls = 'bg-[#FFE4E4] dark:bg-[#3B1212] border-[#E85151]';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAnswerDuel(idx)}
                    className={`rounded-[12px] border p-4 text-right text-sm font-bold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
          التحدي المباشر
        </h1>
        <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] mt-0.5">
          نافس زملاءك بسرعة الإجابة عبر المطابقة العشوائية أو تحدي صديق باليوزر
        </p>
      </div>

      {/* Mode Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[12px] bg-[#D6F7FB] dark:bg-[#043038] flex items-center justify-center text-[#009DB0] dark:text-[#00D4E8]">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
                مطابقة عشوائية
              </h2>
              <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
                أنشئ غرفة انتظار في مادتك المفضلة
              </p>
            </div>
          </div>

          <select
            value={selectedSubj}
            onChange={(e) => setSelectedSubj(e.target.value as SubjectId)}
            className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm"
          >
            {ALL_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            disabled={creating}
            onClick={handleStartRandom}
            className="w-full rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-sm py-3 transition disabled:opacity-60"
          >
            إنشاء غرفة تحدي
          </button>
        </div>

        <form
          onSubmit={handleDirectChallenge}
          className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[12px] bg-[#FFF3D1] dark:bg-[#3A2900] flex items-center justify-center text-[#FFB820]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
                تحدي صديق مباشر
              </h2>
              <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
                أرسل دعوة تحدي عبر اليوزر (@username)
              </p>
            </div>
          </div>

          <input
            type="text"
            value={friendHandle}
            onChange={(e) => setFriendHandle(e.target.value)}
            placeholder="مثال: @ALI"
            dir="ltr"
            className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm text-left"
          />

          <button
            type="submit"
            disabled={creating || !friendHandle.trim()}
            className="w-full rounded-[10px] bg-[#FFB820] hover:bg-[#FFD452] text-[#111D24] font-display font-bold text-sm py-3 transition disabled:opacity-60"
          >
            إرسال تحدي مباشر
          </button>
        </form>
      </div>

      {/* Waiting Rooms */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
          غرف التحدي المتاحة ({waitingRooms.length})
        </h2>
        {waitingRooms.length === 0 ? (
          <div className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-8 text-center text-sm text-[#4D6472] dark:text-[#9EB5C2]">
            لا توجد غرف انتظار مفتوحة حالياً — أنشئ غرفة لبدء المنافسة!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {waitingRooms.map((room) => {
              const subj = SUBJECT_MAP[room.subjectId];
              return (
                <div
                  key={room.id}
                  className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${subj?.color || '#00D4E8'}22`, color: subj?.color || '#00D4E8' }}
                    >
                      <SubjectIcon iconKey={subj?.iconKey || 'book-open'} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#111D24] dark:text-[#F4F9FB] truncate">
                        {room.hostName} (@{room.hostUsername})
                      </p>
                      <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">
                        {subj?.name} · {room.mode === 'direct' ? 'تحدي خاص' : 'مفتوح للجميع'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleJoin(room)}
                    className="px-4 py-2 rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-xs shrink-0"
                  >
                    انضم
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Results */}
      {recentRooms.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
            آخر النتائج المباشرة
          </h2>
          <div className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] divide-y divide-[#CBDCE3]/60 dark:divide-[#1E323D]">
            {recentRooms.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between text-sm gap-3">
                <span className="truncate font-display font-semibold">
                  {r.hostName} <span className="text-[#00D4E8] tabular-nums">{r.hostScore}</span> —{' '}
                  <span className="text-[#FFB820] tabular-nums">{r.guestScore}</span> {r.guestName || 'ضيف'}
                </span>
                <span className="text-xs text-[#4D6472] dark:text-[#9EB5C2] shrink-0">
                  {SUBJECT_MAP[r.subjectId]?.shortName}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
