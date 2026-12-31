import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  Dna,
  Download,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { BRAND_IMAGES } from '../lib/constants';

export const DukanLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showBadgeText?: boolean;
  className?: string;
}> = ({ size = 'md', showBadgeText = true, className = '' }) => {
  const [imgErr, setImgErr] = useState(false);
  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'md'
        ? 'w-14 h-14'
        : size === 'lg'
          ? 'w-28 h-28'
          : 'w-40 h-40';

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 border-2 border-[#00D4E8] shadow-[0_0_24px_rgba(0,212,232,0.38)] bg-[#132028] select-none ${dims} ${className}`}
    >
      {!imgErr ? (
        <img
          src={BRAND_IMAGES.logo}
          alt="دكان الثالث متوسط"
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#182A35] to-[#043038] text-[#00D4E8] font-display font-bold text-xs text-center p-1">
          دكان
        </div>
      )}
      {showBadgeText && (size === 'lg' || size === 'xl') && (
        <div className="absolute inset-x-[17%] top-[43%] h-[19%] flex items-center justify-center pointer-events-none">
          <span
            className={`font-display font-bold text-[#111D24] leading-none tracking-tight whitespace-nowrap ${
              size === 'xl' ? 'text-[10.5px]' : 'text-[7.5px]'
            }`}
          >
            دكان الثالث متوسط
          </span>
        </div>
      )}
    </div>
  );
};

export const SubjectIcon: React.FC<{ iconKey: string; className?: string }> = ({
  iconKey,
  className = 'w-6 h-6',
}) => {
  switch (iconKey) {
    case 'landmark':
      return <Landmark className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'flask-conical':
      return <FlaskConical className={className} />;
    case 'dna':
      return <Dna className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'clipboard-check':
      return <ClipboardCheck className={className} />;
    default:
      return <BookOpen className={className} />;
  }
};

/** Full-screen fireworks + falling rose petals overlay with ZERO text or dates */
export const CelebrationOverlay: React.FC<{
  active: boolean;
  onDone?: () => void;
  durationMs?: number;
}> = ({ active, onDone, durationMs = 4200 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#FFB820', '#00D4E8', '#E85151', '#FF7AB6', '#42B84A', '#FFFFFF'];
    let rafId = 0;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      life: number;
      maxLife: number;
      petal?: boolean;
      rot?: number;
      vrot?: number;
    }

    const particles: Particle[] = [];
    const spawnBurst = (cx: number, cy: number) => {
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const speed = 2.2 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          life: 0,
          maxLife: 65 + Math.random() * 35,
        });
      }
    };

    // Initial fireworks bursts
    spawnBurst(w * 0.25, h * 0.3);
    spawnBurst(w * 0.75, h * 0.28);
    spawnBurst(w * 0.5, h * 0.22);

    // Falling rose petals
    for (let i = 0; i < 48; i++) {
      particles.push({
        x: Math.random() * w,
        y: -Math.random() * h * 0.8,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.8 + Math.random() * 2.2,
        size: 6 + Math.random() * 6,
        color: palette[Math.floor(Math.random() * 5)],
        alpha: 0.9,
        life: 0,
        maxLife: 320,
        petal: true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
      });
    }

    let frame = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      frame++;
      ctx.clearRect(0, 0, w, h);

      if (frame % 48 === 0 && now - startTime < durationMs - 900) {
        spawnBurst(w * (0.18 + Math.random() * 0.64), h * (0.18 + Math.random() * 0.35));
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;

        if (p.petal) {
          p.x += Math.sin(p.life * 0.04) * 0.7;
          p.rot = (p.rot || 0) + (p.vrot || 0);
          p.alpha = Math.max(0, 1 - Math.max(0, now - startTime - (durationMs - 1000)) / 1000);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (p.y > h + 30) {
            p.y = -20;
            p.x = Math.random() * w;
          }
        } else {
          p.vy += 0.065;
          p.vx *= 0.985;
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
          }
        }
      }

      if (now - startTime < durationMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        onDone?.();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, durationMs, onDone]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[120] pointer-events-none"
    />
  );
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);
    setIsIOS(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center gap-1.5 rounded-[10px] bg-[#00D4E8] hover:bg-[#33E8F8] text-[#111D24] font-display font-bold transition whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-[10px] border border-[#00D4E8]/50 text-[#009DB0] dark:text-[#00D4E8] px-3 py-1.5 text-xs font-display font-semibold hover:bg-[#D6F7FB] dark:hover:bg-[#043038] transition whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>تثبيت على iOS</span>
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-6 text-right shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-[#111D24] dark:text-[#F4F9FB]">تثبيت دكان الثالث متوسط</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg hover:bg-[#E8F1F4] dark:hover:bg-[#132028]"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] leading-relaxed">
                1. اضغط على زر <strong>مشاركة (Share)</strong> في شريط متصفح سفاري.
                <br />
                2. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-[10px] bg-[#00D4E8] text-[#111D24] py-2.5 text-sm font-bold"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-[10px] bg-[#FFB820] text-[#111D24] px-3.5 py-2 text-xs font-display font-bold shadow-lg">
      <WifiOff className="w-4 h-4" />
      <span>وضع بدون إنترنت — يتم استخدام النسخة المحلية</span>
    </div>
  );
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع' };
  }
  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F8FA] dark:bg-[#000000] p-6 text-center">
          <div className="max-w-md w-full rounded-[22px] bg-white dark:bg-[#0C1419] border border-[#CBDCE3] dark:border-[#1E323D] p-8">
            <DukanLogo size="lg" className="mx-auto mb-4" />
            <h2 className="text-xl font-bold text-[#111D24] dark:text-[#F4F9FB] mb-2">
              عذراً، واجهنا عطلاً بسيطاً
            </h2>
            <p className="text-sm text-[#4D6472] dark:text-[#9EB5C2] mb-5">
              يمكنك إعادة تحميل الصفحة والعودة للمتابعة فوراً.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-[10px] bg-[#00D4E8] text-[#111D24] font-bold"
            >
              إعادة التحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
