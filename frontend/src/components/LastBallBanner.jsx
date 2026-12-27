import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, AlertTriangle, Zap, Info } from 'lucide-react';

const SEVERITY_STYLES = {
  CRITICAL: 'from-[#FF7A1A]/25 via-red-500/20 to-[#FF7A1A]/20 border-[#FF7A1A]/70 text-white shadow-[0_0_24px_-6px_rgba(255,122,26,0.55)]',
  HIGH: 'from-[#00CFEA]/22 via-[#17212B]/85 to-[#FF7A1A]/18 border-[#00CFEA]/60 text-white',
  INFO: 'from-[#00CFEA]/16 via-[#17212B]/80 to-[#00AFC8]/14 border-[#00CFEA]/40 text-slate-100',
  SUCCESS: 'from-[#00CFEA]/28 via-[#00AFC8]/20 to-[#FF7A1A]/15 border-[#00CFEA]/70 text-white',
};

function BannerIcon({ type, severity }) {
  if (type === 'LAST_BALL_OF_INNINGS' || type === 'ONE_RUN_NEEDED' || type === 'FINAL_OVER') {
    return <Flame className="w-4 h-4 text-[#FF7A1A] shrink-0" />;
  }
  if (severity === 'CRITICAL') return <AlertTriangle className="w-4 h-4 text-[#FF7A1A] shrink-0" />;
  if (severity === 'HIGH') return <Zap className="w-4 h-4 text-[#00CFEA] shrink-0" />;
  return <Info className="w-4 h-4 text-[#00CFEA] shrink-0" />;
}

export default function LastBallBanner({ notifications = [] }) {
  if (!notifications || notifications.length === 0) return null;

  return (
    <div className="space-y-1.5" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {notifications.map((n) => {
          const style = SEVERITY_STYLES[n.severity] || SEVERITY_STYLES.INFO;
          return (
            <motion.div
              key={`${n.type}-${n.title}`}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className={`rounded-2xl px-3.5 py-2 bg-gradient-to-r border backdrop-blur-md flex flex-wrap items-center justify-between gap-2 ${style}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BannerIcon type={n.type} severity={n.severity} />
                <span className="font-display font-extrabold text-xs sm:text-sm tracking-wide uppercase">
                  {n.title}
                </span>
                <span className="text-[11px] sm:text-xs text-slate-200 truncate">
                  {n.message}
                </span>
              </div>
              {n.severity === 'CRITICAL' && (
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-[#FF7A1A]/30 border border-[#FF7A1A]/60 text-white shrink-0">
                  Match Point
                </span>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
