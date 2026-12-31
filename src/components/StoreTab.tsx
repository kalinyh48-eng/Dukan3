import React, { useState } from 'react';
import { AtSign, CheckCircle2, FileText, Lock, ShoppingBag } from 'lucide-react';
import type { LibraryItem, StoreUsername, UserProfile } from '../types';
import { SUBJECT_MAP } from '../lib/constants';

interface StoreTabProps {
  profile: UserProfile;
  usernames: StoreUsername[];
  paidLibraryItems: LibraryItem[];
  onBuyUsername: (item: StoreUsername) => Promise<void>;
  onPurchaseLibraryItem: (item: LibraryItem) => void;
}

export const StoreTab: React.FC<StoreTabProps> = ({
  profile,
  usernames,
  paidLibraryItems,
  onBuyUsername,
  onPurchaseLibraryItem,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const owned = profile.ownedUsernames || [];
  const purchasedLibs = profile.purchasedLibraryIds || [];

  const handleBuy = async (u: StoreUsername) => {
    setBusyId(u.id);
    try {
      await onBuyUsername(u);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#111D24] dark:text-[#F4F9FB]">
            متجر الدكان
          </h1>
          <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] mt-0.5">
            استبدل نقاط إجاباتك الصحيحة بيوزرات نادرة وملازم مميزة
          </p>
        </div>
        <div className="rounded-[12px] bg-[#FFF3D1] dark:bg-[#3A2900] text-[#FFB820] px-4 py-2 font-display font-bold text-sm tabular-nums flex items-center gap-2">
          <ShoppingBag className="w-4 h-4" />
          <span>رصيدك: {profile.points} نقطة</span>
        </div>
      </div>

      {/* Rare Usernames */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
          اليوزرات المميزة والنادرة
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {usernames.map((u) => {
            const isMine = u.ownerUid === profile.uid || owned.includes(u.handle);
            const canAfford = profile.points >= u.price;
            const rarityColor =
              u.rarity === 'legendary'
                ? '#FFB820'
                : u.rarity === 'rare'
                  ? '#00D4E8'
                  : '#1ABC9C';
            const rarityLabel =
              u.rarity === 'legendary' ? 'أسطوري' : u.rarity === 'rare' ? 'نادر' : 'مميز';

            return (
              <div
                key={u.id}
                className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 text-center flex flex-col justify-between gap-4"
              >
                <div>
                  <span
                    className="text-[11px] font-display font-bold"
                    style={{ color: rarityColor }}
                  >
                    {rarityLabel}
                  </span>
                  <div className="mt-2 flex items-center justify-center gap-1 font-display font-bold text-2xl sm:text-3xl text-[#111D24] dark:text-[#F4F9FB]" dir="ltr">
                    <AtSign className="w-5 h-5" style={{ color: rarityColor }} />
                    <span>{u.handle}</span>
                  </div>
                  <p className="mt-2 text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                    {u.price} نقطة
                  </p>
                </div>

                {isMine ? (
                  <div className="rounded-[10px] bg-[#D9F7DB] dark:bg-[#0F3613] text-[#42B84A] py-2 text-xs font-display font-bold flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مملوك لك</span>
                  </div>
                ) : !u.available ? (
                  <div className="rounded-[10px] bg-[#E8F1F4] dark:bg-[#132028] text-[#4D6472] dark:text-[#9EB5C2] py-2 text-xs font-display font-bold">
                    مباع
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford || busyId === u.id}
                    onClick={() => handleBuy(u)}
                    className="w-full rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold text-xs py-2.5 transition disabled:opacity-45"
                  >
                    {canAfford ? 'شراء الآن' : 'نقاط غير كافية'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Paid Library Items */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg text-[#111D24] dark:text-[#F4F9FB]">
          الملازم والملخصات المدفوعة بالنقاط
        </h2>
        {paidLibraryItems.length === 0 ? (
          <div className="rounded-[16px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-8 text-center text-sm text-[#4D6472] dark:text-[#9EB5C2]">
            جميع الملازم الحالية مجانية!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paidLibraryItems.map((item) => {
              const unlocked = purchasedLibs.includes(item.id);
              const subj = SUBJECT_MAP[item.subjectId];
              return (
                <div
                  key={item.id}
                  className="rounded-[18px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${subj?.color || '#FFB820'}22`, color: subj?.color || '#FFB820' }}
                    >
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm text-[#111D24] dark:text-[#F4F9FB] truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#4D6472] dark:text-[#9EB5C2] tabular-nums">
                        {subj?.shortName} · {item.extension} · {item.price} نقطة
                      </p>
                    </div>
                  </div>
                  {unlocked ? (
                    <span className="text-xs font-display font-bold text-[#42B84A] flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>مفتوح</span>
                    </span>
                  ) : (
                    <button
                      onClick={() => onPurchaseLibraryItem(item)}
                      disabled={profile.points < item.price}
                      className="rounded-[10px] bg-[#FFB820] hover:bg-[#FFD452] text-[#111D24] font-display font-bold text-xs px-4 py-2 flex items-center gap-1.5 shrink-0 disabled:opacity-45"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>شراء</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
