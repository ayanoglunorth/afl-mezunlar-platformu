'use client';

import { motion, useReducedMotion } from 'motion/react';

export function RouteTransition({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) return <>{children}</>;

  return (
    <motion.div
      initial={{ opacity: 0.96 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.08, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
