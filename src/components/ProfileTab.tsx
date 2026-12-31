import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  Share2,
  Shield,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppConfig,
  AppRating,
  DisplayNameRequest,
  UserPrivateInfo,
  UserProfile,
  UsernameRequest,
} from '../types';
import { formatArabicDuration } from '../lib/constants';
import { playNotificationChime, setSoundEnabled } from '../lib/sound';
import { PWAInstallButton } from './BrandUI';

interface ProfileTabProps {
  profile: UserProfile;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  config: AppConfig;
  myUsernameRequests: UsernameRequest[];
  myNameRequests: DisplayNameRequest[];
  myRating: AppRating | null;
  onUpdatePrefs: (prefs: Partial<UserPrivateInfo>) => Promise<void>;
  onRequestUsername: (requestedUsername: string) => Promise<void>;
  onRequestDisplayName: (requestedName: string) => Promise<void>;
  onSubmitRating: (stars: number, comment: string) => Promise<void>;
  onOpenAdmin: () => void;
  onSignOut: () => Promise<void>;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  profile,
  privateInfo,
  isAdmin,
  config,
  myUsernameRequests,
  myNameRequests,
  myRating,
  onUpdatePrefs,
  onRequestUsername,
  onRequestDisplayName,
  onSubmitRating,
  onOpenAdmin,
  onSignOut,
}) => {
  const [showUserReq, setShowUserReq] = useState(false);
  const [showNameReq, setShowNameReq] = useState(false);
  const [newUserHandle, setNewUserHandle] = useState('');
  const [newDispName, setNewDispName] = useState('');
  const [reqMsg, setReqMsg] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const soundOn = privateInfo?.soundEnabled ?? true;
  const intervalHours = privateInfo?.notifIntervalHours ?? config.defaultNotifIntervalHours;
  const startHour = privateInfo?.notifStartHour ?? config.defaultNotifStartHour;
  const endHour = privateInfo?.notifEndHour ?? config.defaultNotifEndHour;

  const handleToggleSound = async () => {
    const next = !soundOn;
    setSoundEnabled(next);
    await onUpdatePrefs({ soundEnabled: next });
  };

  const handleTestNotification = () => {
    playNotificationChime(true);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('دكان الثالث متوسط', {
        body: 'حان وقت سؤال المراجعة اليومي! افتح الدكان واجمع نقاطك.',
        icon: '/pwa-192x192.png',
      });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
      Notification.requestPermission().catch(() => {});
    }
    setNotifFeedback('تم إرسال إشعار وتنبيه تجريبي بنجاح');
    setTimeout(() => setNotifFeedback(null), 2600);
  };

  const handleShare = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'دكان الثالث متوسط',
          text: 'منصة تعليمية تفاعلية لطلاب الثالث متوسط في العراق',
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setNotifFeedback('تم نسخ رابط المنصة لمشاركته');
        setTimeout(() => setNotifFeedback(null), 2400);
      }
    } catch {
      // Cancelled
    }
  };

  const submitUsernameReq = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newUserHandle.replace(/^@/, '').trim();
    if (cleaned.length < 4 || cleaned.length > 20) {
      setReqMsg('يجب أن يتكون اليوزر من 4 إلى 20 حرفاً');
      return;
    }
    await onRequestUsername(cleaned);
    setNewUserHandle('');
    setShowUserReq(false);
    setReqMsg('تم إرسال طلب تغيير اليوزر لمراجعة الإدارة');
    setTimeout(() => setReqMsg(null), 3000);
  };

  const submitNameReq = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDispName.trim();
    if (cleaned.length < 2) return;
    await onRequestDisplayName(cleaned);
    setNewDispName('');
    setShowNameReq(false);
    setReqMsg('تم إرسال طلب تغيير الاسم لمراجعة الإدارة');
    setTimeout(() => setReqMsg(null), 3000);
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      {/* Header Card */}
      <div className="rounded-[24px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#00D4E8] bg-[#132028] shrink-0 flex items-center justify-center">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-bold text-xl text-[#00D4E8]">
                  {profile.displayName.slice(0, 1)}
                </span>
              )}
            </div>
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#111D24] dark:text-[#F4F9FB]">
                {profile.displayName}
              </h1>
              <p className="text-sm text-[#009DB0] dark:text-[#00D4E8] font-display font-bold" dir="ltr">
                @{profile.username}
              </p>
              {isAdmin && (
                <span className="inline-block mt-1 text-xs font-display font-bold text-[#FFB820]">
                  صلاحية كاملة · إدارة المنصة
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                onClick={onOpenAdmin}
                className="flex items-center gap-2 rounded-[10px] bg-[#132028] border border-[#FFB820]/60 text-[#FFD452] font-display font-bold text-xs px-4 py-2.5"
              >
                <Shield className="w-4 h-4" />
                <span>لوحة تحكم الأدمن</span>
              </button>
            )}
            <PWAInstallButton compact />
            {config.showShareButton && (
              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#111D24] dark:text-[#F4F9FB] font-display font-semibold text-xs px-3.5 py-2.5"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3 pt-5 border-t border-[#CBDCE3]/60 dark:border-[#1E323D] text-center">
          <div>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">النقاط</p>
            <p className="font-display font-bold text-xl text-[#FFB820] tabular-nums">{profile.points}</p>
          </div>
          <div>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">الصحيحة</p>
            <p className="font-display font-bold text-xl text-[#42B84A] tabular-nums">{profile.correctCount}</p>
          </div>
          <div>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">الخاطئة</p>
            <p className="font-display font-bold text-xl text-[#E85151] tabular-nums">{profile.wrongCount}</p>
          </div>
          <div>
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">السلسلة</p>
            <p className="font-display font-bold text-xl text-[#009DB0] dark:text-[#00D4E8] tabular-nums">{profile.streak}</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2]">وقت الدراسة</p>
            <p className="font-display font-bold text-sm text-[#111D24] dark:text-[#F4F9FB] mt-1">
              {formatArabicDuration(profile.studySeconds)}
            </p>
          </div>
        </div>

        {/* Action Buttons for requests */}
        <div className="mt-5 flex flex-wrap gap-2">
          {config.allowDisplayNameRequests && (
            <button
              onClick={() => setShowNameReq(true)}
              className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] px-3.5 py-2 text-xs font-display font-semibold hover:border-[#00D4E8] transition"
            >
              طلب تغيير الاسم الظاهر
            </button>
          )}
          {config.allowUsernameRequests && (
            <button
              onClick={() => setShowUserReq(true)}
              className="rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] px-3.5 py-2 text-xs font-display font-semibold hover:border-[#00D4E8] transition"
            >
              طلب تغيير اليوزر
            </button>
          )}
        </div>

        {reqMsg && (
          <p className="mt-3 text-xs font-display font-bold text-[#42B84A]">{reqMsg}</p>
        )}
      </div>

      {/* Pending / Previous Requests */}
      {(myUsernameRequests.length > 0 || myNameRequests.length > 0) && (
        <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
            متابعة طلبات التغيير
          </h2>
          {myUsernameRequests.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs border-b border-[#CBDCE3]/40 dark:border-[#1E323D] pb-2">
              <span>طلب يوزر: <strong dir="ltr">@{r.requestedUsername}</strong></span>
              <span className={r.status === 'approved' ? 'text-[#42B84A]' : r.status === 'rejected' ? 'text-[#E85151]' : 'text-[#FFB820]'}>
                {r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                {r.adminNote ? ` · ${r.adminNote}` : ''}
              </span>
            </div>
          ))}
          {myNameRequests.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs border-b border-[#CBDCE3]/40 dark:border-[#1E323D] pb-2">
              <span>طلب اسم: <strong>{r.requestedName}</strong></span>
              <span className={r.status === 'approved' ? 'text-[#42B84A]' : r.status === 'rejected' ? 'text-[#E85151]' : 'text-[#FFB820]'}>
                {r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                {r.adminNote ? ` · ${r.adminNote}` : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Sound & Notifications Settings */}
      <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#00D4E8]" />
          <h2 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
            إعدادات التنبيهات والأصوات
          </h2>
        </div>

        <label className="flex items-center justify-between text-sm cursor-pointer">
          <span className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#4D6472] dark:text-[#9EB5C2]" />
            <span>صوت فتح الباب والمؤثرات الصوتية</span>
          </span>
          <input
            type="checkbox"
            checked={soundOn}
            onChange={handleToggleSound}
            className="w-4 h-4 accent-[#00D4E8]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <label className="text-xs space-y-1">
            <span className="block font-display font-semibold text-[#4D6472] dark:text-[#9EB5C2]">تكرار الأسئلة الدورية</span>
            <select
              value={intervalHours}
              onChange={(e) => onUpdatePrefs({ notifIntervalHours: Number(e.target.value) as 1 | 2 | 3 | 6 })}
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm"
            >
              <option value={1}>كل ساعة</option>
              <option value={2}>كل ساعتين</option>
              <option value={3}>كل 3 ساعات</option>
              <option value={6}>كل 6 ساعات</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="block font-display font-semibold text-[#4D6472] dark:text-[#9EB5C2]">ساعة البداية</span>
            <input
              type="number"
              min={0}
              max={23}
              value={startHour}
              onChange={(e) => onUpdatePrefs({ notifStartHour: Number(e.target.value) })}
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="block font-display font-semibold text-[#4D6472] dark:text-[#9EB5C2]">ساعة النهاية</span>
            <input
              type="number"
              min={0}
              max={23}
              value={endHour}
              onChange={(e) => onUpdatePrefs({ notifEndHour: Number(e.target.value) })}
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2 text-sm tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playNotificationChime(true);
              setNotifFeedback('تم تشغيل رنة التنبيه');
              setTimeout(() => setNotifFeedback(null), 2000);
            }}
            className="rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] px-3.5 py-2 text-xs font-display font-bold"
          >
            تجربة الرنة
          </button>
          <button
            type="button"
            onClick={handleTestNotification}
            className="rounded-[10px] bg-[#00D4E8] text-[#111D24] px-3.5 py-2 text-xs font-display font-bold"
          >
            إشعار تجريبي
          </button>
          {notifFeedback && (
            <span className="text-xs text-[#42B84A] font-display font-semibold">{notifFeedback}</span>
          )}
        </div>
      </div>

      {/* Rating Card */}
      {config.showRatingCard && (
        <div className="rounded-[20px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#111D24] dark:text-[#F4F9FB]">
            تقييم منصة دكان الثالث متوسط
          </h2>
          {myRating ? (
            <div className="flex items-center gap-2 text-sm text-[#42B84A] font-display font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              <span>شكراً لك! تم تسجيل تقييمك ({myRating.stars} نجوم).</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStars(n)}
                    className="p-1"
                    aria-label={`${n} نجوم`}
                  >
                    <Star
                      className={`w-7 h-7 transition ${
                        n <= stars ? 'fill-[#FFB820] text-[#FFB820]' : 'text-[#CBDCE3] dark:text-[#1E323D]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="اكتب رأيك أو اقتراحك لتحسين المنصة (اختياري)"
                className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] p-3 text-sm"
              />
              <button
                type="button"
                onClick={() => onSubmitRating(stars, comment)}
                className="rounded-[10px] bg-[#FFB820] text-[#111D24] font-display font-bold text-xs px-5 py-2.5"
              >
                إرسال التقييم
              </button>
            </div>
          )}
        </div>
      )}

      {/* Session Info & Sign Out */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
          <Clock className="w-4 h-4" />
          <span>عدد الجلسات: {profile.sessionCount}</span>
        </div>
        <button
          onClick={onSignOut}
          className="flex items-center gap-2 rounded-[10px] bg-[#FFE4E4] dark:bg-[#3B1212] text-[#E85151] font-display font-bold text-xs px-4 py-2.5"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>

      {/* Username Request Modal */}
      {showUserReq && (
        <div className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitUsernameReq} className="w-full max-w-sm rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">طلب تغيير اليوزر</h3>
              <button type="button" onClick={() => setShowUserReq(false)}><X className="w-5 h-5" /></button>
            </div>
            <input
              type="text"
              required
              minLength={4}
              maxLength={20}
              dir="ltr"
              value={newUserHandle}
              onChange={(e) => setNewUserHandle(e.target.value)}
              placeholder="مثال: mustafa_iq"
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm text-left"
            />
            <button type="submit" className="w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-2.5">
              إرسال الطلب
            </button>
          </form>
        </div>
      )}

      {/* Display Name Request Modal */}
      {showNameReq && (
        <div className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitNameReq} className="w-full max-w-sm rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">طلب تغيير الاسم الظاهر</h3>
              <button type="button" onClick={() => setShowNameReq(false)}><X className="w-5 h-5" /></button>
            </div>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={newDispName}
              onChange={(e) => setNewDispName(e.target.value)}
              placeholder="الاسم الجديد"
              className="w-full rounded-[10px] border border-[#CBDCE3] dark:border-[#1E323D] bg-[#F4F8FA] dark:bg-[#132028] px-3 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] font-display font-bold text-sm py-2.5">
              إرسال الطلب
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
