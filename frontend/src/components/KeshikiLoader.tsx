import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';

export const KamonCrest: React.FC<{ size?: number; spinning?: boolean; animatedDraw?: boolean }> = ({
  size = 88,
  spinning = false,
  animatedDraw = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={spinning ? 'animate-spin' : ''}
    style={spinning ? { animationDuration: '2.2s' } : undefined}
  >
    {/* Outer Mist Ring */}
    <motion.circle
      cx="50"
      cy="50"
      r="45"
      stroke="#D4AF37"
      strokeWidth="0.9"
      strokeOpacity="0.65"
      strokeDasharray={animatedDraw ? '1' : '6 4'}
      pathLength={animatedDraw ? 1 : undefined}
      initial={animatedDraw ? { strokeDashoffset: 1 } : false}
      animate={animatedDraw ? { strokeDashoffset: 0 } : undefined}
      transition={animatedDraw ? { duration: 1.1, ease: [0.22, 1, 0.36, 1] } : undefined}
    />
    {/* Inner Ring */}
    <motion.circle
      cx="50"
      cy="50"
      r="37"
      stroke="#D4AF37"
      strokeWidth="1.1"
      strokeOpacity="0.9"
      strokeDasharray={animatedDraw ? '1' : undefined}
      pathLength={animatedDraw ? 1 : undefined}
      initial={animatedDraw ? { strokeDashoffset: 1 } : false}
      animate={animatedDraw ? { strokeDashoffset: 0 } : undefined}
      transition={animatedDraw ? { duration: 1.1, delay: 0.08, ease: [0.22, 1, 0.36, 1] } : undefined}
    />
    {/* Twin Snow Peaks */}
    <motion.path
      d="M16 68 L41 25 L53 45 L66 30 L84 68 Z"
      stroke="#D4AF37"
      strokeWidth="1.6"
      fill="rgba(15, 27, 45, 0.85)"
      strokeDasharray={animatedDraw ? '1' : undefined}
      pathLength={animatedDraw ? 1 : undefined}
      initial={animatedDraw ? { strokeDashoffset: 1 } : false}
      animate={animatedDraw ? { strokeDashoffset: 0 } : undefined}
      transition={animatedDraw ? { duration: 1.1, delay: 0.12, ease: [0.22, 1, 0.36, 1] } : undefined}
    />
    <path d="M41 25 L48 39 L37 44 L32 39 Z" fill="#F8FAFC" fillOpacity="0.88" />
    <path d="M66 30 L72 42 L63 44 L59 38 Z" fill="#F8FAFC" fillOpacity="0.72" />
    {/* Vermilion Hanko 山 Seal */}
    <rect x="42" y="54" width="16" height="16" rx="2" fill="#D9381E" />
    <text
      x="50"
      y="65.5"
      textAnchor="middle"
      fill="#F8FAFC"
      fontSize="10.5"
      fontFamily="'Shippori Mincho', serif"
      fontWeight="700"
    >
      山
    </text>
  </svg>
);

export const KeshikiLoader: React.FC = () => {
  const [bootVisible, setBootVisible] = useState(true);
  const [altitude, setAltitude] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const location = useLocation();

  // True Full-Viewport Boot Loader (1.4s) + Altimeter Tick (0,000m -> 8,848m)
  useEffect(() => {
    const start = performance.now();
    const duration = 1150;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAltitude(Math.round(eased * 8848));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    const timer = window.setTimeout(() => setBootVisible(false), 1400);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, []);

  // 450ms Route / Tab Transition Indicator
  useEffect(() => {
    if (bootVisible) return;
    setRouteLoading(true);
    const timer = window.setTimeout(() => setRouteLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [location.pathname, bootVisible]);

  return (
    <>
      <AnimatePresence>
        {bootVisible && (
          <motion.div
            key="boot-curtain"
            initial={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F1B2D] seigaiha-watermark washi-grain pointer-events-auto"
            aria-label="Loading Himalaya Keshiki"
          >
            <div className="relative z-10 flex items-center gap-8 px-6">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center"
              >
                <KamonCrest size={104} animatedDraw />
                <div className="mt-6 font-sans text-2xl font-medium tracking-[0.18em] text-[#D4AF37] tabular-nums sm:text-3xl">
                  {altitude.toLocaleString('en-US').padStart(5, '0')}
                  <span className="ml-1.5 text-sm font-normal text-[#F8FAFC]/75">m</span>
                </div>
                <div className="mt-2 text-xs tracking-[0.22em] text-slate-300/75">
                  Himalaya Keshiki · Sagarmatha
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className="tategaki hidden h-48 border-l border-[#D4AF37]/35 pl-5 font-mincho text-sm text-[#F8FAFC]/90 sm:block"
              >
                ヒマラヤ景色 — 神々の座へ
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Route / Tab Transition: 3px Gold-Leaf Top Progress Bar + Shoji Crest Badge (450ms) */}
      <AnimatePresence>
        {routeLoading && (
          <>
            <motion.div
              key="route-bar"
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              style={{ transformOrigin: 'left' }}
              className="fixed inset-x-0 top-0 z-[100] h-[3px] bg-gradient-to-r from-[#D4AF37] via-[#F8FAFC] to-[#D9381E]"
            />
            <motion.div
              key="route-shoji-badge"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="fixed right-6 top-[118px] z-[95] flex items-center gap-2.5 rounded-lg border border-white/16 bg-[#0F1B2D]/90 px-3.5 py-2 shadow-xl backdrop-blur-md"
            >
              <KamonCrest size={22} spinning />
              <span className="text-xs font-medium tracking-wider text-[#D4AF37]">
                ヒマラヤ景色
              </span>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
