import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Unlock } from 'lucide-react';
import { BRAND_IMAGES } from '../lib/constants';
import { playDoorOpenSound } from '../lib/sound';

interface SplashStorefrontProps {
  onEntered: () => void;
}

export const SplashStorefront: React.FC<SplashStorefrontProps> = ({ onEntered }) => {
  const [dragX, setDragX] = useState(0);
  const [isOpening, setIsOpening] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const startXRef = useRef<number | null>(null);

  const triggerOpen = () => {
    if (isOpening) return;
    setIsOpening(true);
    playDoorOpenSound();
    setTimeout(() => {
      setIsFading(true);
    }, 620);
    setTimeout(() => {
      onEntered();
    }, 1050);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isOpening) return;
    startXRef.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (startXRef.current === null || isOpening) return;
    const delta = e.clientX - startXRef.current;
    const clamped = Math.max(-110, Math.min(110, delta));
    setDragX(clamped);
    if (Math.abs(clamped) > 58) {
      startXRef.current = null;
      triggerOpen();
    }
  };

  const handlePointerUp = () => {
    if (startXRef.current === null) return;
    startXRef.current = null;
    if (Math.abs(dragX) > 45) {
      triggerOpen();
    } else {
      setDragX(0);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[150] flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#0A98E6] via-[#42B8F2] to-[#132028] transition-opacity duration-500 ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Storefront Illustration */}
      <div className="relative w-full h-full flex items-center justify-center">
        <img
          src={BRAND_IMAGES.splash}
          alt="واجهة دكان الثالث متوسط"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A98E6]/25 via-transparent to-[#132028]/70 pointer-events-none" />

        {/* Crisp Arabic Signboard Plaque Overlaid on top marquee region */}
        <div className="absolute top-[11%] sm:top-[12%] md:top-[15%] inset-x-0 flex justify-center px-4 pointer-events-none">
          <div className="relative w-full max-w-[360px] sm:max-w-[440px] md:max-w-[520px] rounded-[20px] bg-[#132028]/95 border-2 border-[#00D4E8] shadow-[0_0_32px_rgba(0,212,232,0.55)] py-3 sm:py-4 px-5 text-center backdrop-blur-sm">
            {/* Warm top bulbs */}
            <div className="flex items-center justify-around -mt-5 sm:-mt-6 mb-2 px-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  className="w-2.5 h-2.5 rounded-full bg-[#FFD452] shadow-[0_0_10px_#FFB820] animate-bulb"
                  style={{ animationDelay: `${idx * 0.14}s` }}
                />
              ))}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl text-white leading-tight drop-shadow">
              دكان
            </h1>
            <p className="font-display font-bold text-xl sm:text-2xl md:text-3xl text-[#00D4E8] drop-shadow-[0_0_12px_rgba(0,212,232,0.7)] mt-0.5">
              الثالث متوسط
            </p>
          </div>
        </div>

        {/* Interactive Sliding Glass Doors Panel in center doorway */}
        <div className="relative mt-[22vh] sm:mt-[24vh] w-[min(90vw,400px)] h-[44vh] sm:h-[46vh] rounded-t-[28px] overflow-hidden border-2 border-[#00D4E8]/70 shadow-[0_20px_60px_rgba(0,0,0,0.65)] bg-[#132028]/35 backdrop-blur-[1px]">
          {/* Warm interior preview behind doors */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FFF3D1]/25 via-[#132028]/40 to-[#043038]/80 flex flex-col items-center justify-center p-6 text-center">
            <p className="font-display font-bold text-white text-xl drop-shadow">أهلاً بك في دكانك</p>
            <p className="text-sm text-[#D6F7FB] mt-1">بوابتك للتفوق في الثالث متوسط</p>
          </div>

          {/* Right Sliding Glass Door */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 border-l border-[#00D4E8]/60 bg-gradient-to-bl from-[#D6F7FB]/30 via-[#132028]/45 to-[#043038]/65 backdrop-blur-md transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: isOpening ? 'translateX(100%)' : 'translateX(0%)',
            }}
          >
            <div className="absolute inset-3 border border-white/15 rounded-t-[18px] pointer-events-none" />
            <div className="absolute inset-y-12 left-3 w-1.5 rounded-full bg-[#CBDCE3]/80 shadow" />
          </div>

          {/* Left Sliding Glass Door */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 border-r border-[#00D4E8]/60 bg-gradient-to-br from-[#D6F7FB]/30 via-[#132028]/45 to-[#043038]/65 backdrop-blur-md transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: isOpening ? 'translateX(-100%)' : 'translateX(0%)',
            }}
          >
            <div className="absolute inset-3 border border-white/15 rounded-t-[18px] pointer-events-none" />
            <div className="absolute inset-y-12 right-3 w-1.5 rounded-full bg-[#CBDCE3]/80 shadow" />
          </div>

          {/* Interactive Center Lock Handle */}
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-300 ${
              isOpening ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <div className="flex items-center gap-3 sm:gap-5 select-none">
              <ChevronRight className="w-7 h-7 text-[#FFD452] drop-shadow-[0_0_8px_#FFB820] arrow-nudge-right" />
              <button
                type="button"
                onClick={triggerOpen}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ transform: `translateX(${dragX}px)` }}
                aria-label="اسحب أو انقر لفتح الباب"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#182A35] to-[#0C1419] border-2 border-[#00D4E8] shadow-[0_0_30px_rgba(0,212,232,0.55),inset_0_0_16px_rgba(255,184,32,0.2)] flex flex-col items-center justify-center gap-1 cursor-grab active:cursor-grabbing touch-none hover:scale-105 transition-transform"
              >
                {isOpening ? (
                  <Unlock className="w-7 h-7 text-[#42B84A]" />
                ) : (
                  <Lock className="w-7 h-7 text-[#FFD452]" />
                )}
                <span className="text-[11px] font-display font-bold text-[#F4F9FB]">
                  افتح
                </span>
              </button>
              <ChevronLeft className="w-7 h-7 text-[#FFD452] drop-shadow-[0_0_8px_#FFB820] arrow-nudge-left" />
            </div>
            <p className="mt-4 px-4 py-1.5 rounded-[10px] bg-[#132028]/85 text-[#F4F9FB] text-xs font-display font-medium border border-[#00D4E8]/35">
              اسحب القفل يميناً أو يساراً أو انقر للدخول
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
