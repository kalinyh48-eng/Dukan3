import React, { useState } from 'react';
import { Loader2, BookOpen, Trophy, WifiOff, ShieldCheck } from 'lucide-react';
import { DukanLogo } from './BrandUI';

interface LoginViewProps {
  onGoogleLogin: () => Promise<void>;
  errorMsg?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ onGoogleLogin, errorMsg }) => {
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setLoading(true);
    try {
      await onGoogleLogin();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F4F8FA] dark:bg-[#000000] px-4 py-10 relative overflow-hidden">
      {/* Subtle architectural cyan glow */}
      <div
        aria-hidden="true"
        className="absolute -top-32 right-1/2 translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#00D4E8]/10 blur-3xl pointer-events-none"
      />

      <div className="relative w-full max-w-md rounded-[28px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-7 sm:p-9 text-center shadow-xl">
        <div className="flex justify-center mb-5 animate-float-slow">
          <DukanLogo size="xl" />
        </div>

        <h1 className="font-display font-bold text-3xl text-[#111D24] dark:text-[#F4F9FB]">
          دكان الثالث متوسط
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
          منصتك التعليمية التفاعلية للمنهج العراقي — أسئلة وزارية، ملازم وملخصات، تحديات مباشرة، وتعمل دون إنترنت.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2 text-center border-y border-[#CBDCE3]/60 dark:border-[#1E323D] py-4">
          <div>
            <BookOpen className="w-5 h-5 mx-auto text-[#009DB0] dark:text-[#00D4E8] mb-1" />
            <p className="text-xs font-display font-semibold text-[#111D24] dark:text-[#F4F9FB]">8 مواد + وزاري</p>
          </div>
          <div>
            <Trophy className="w-5 h-5 mx-auto text-[#FFB820] mb-1" />
            <p className="text-xs font-display font-semibold text-[#111D24] dark:text-[#F4F9FB]">تحدي ونقاط</p>
          </div>
          <div>
            <WifiOff className="w-5 h-5 mx-auto text-[#42B84A] mb-1" />
            <p className="text-xs font-display font-semibold text-[#111D24] dark:text-[#F4F9FB]">دون إنترنت</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-[12px] bg-[#FFE4E4] dark:bg-[#3B1212] text-[#E85151] px-4 py-2.5 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="mt-6 w-full flex items-center justify-center gap-3 rounded-[14px] bg-[#00D4E8] hover:bg-[#33E8F8] active:scale-[0.99] text-[#111D24] font-display font-bold text-base py-3.5 px-5 transition cursor-pointer disabled:opacity-70 shadow-[0_6px_20px_rgba(0,212,232,0.28)]"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري الدخول...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#111D24"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>تسجيل الدخول عبر Google</span>
            </>
          )}
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-[#4D6472] dark:text-[#9EB5C2]">
          <ShieldCheck className="w-4 h-4 text-[#009DB0] dark:text-[#00D4E8]" />
          <span>حفظ تلقائي لتقدمك ونقاطك عبر حساب Google</span>
        </div>
      </div>
    </div>
  );
};
