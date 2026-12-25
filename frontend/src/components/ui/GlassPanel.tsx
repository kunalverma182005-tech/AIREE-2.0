import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  subtle?: boolean;
  delay?: number;
}

export function GlassPanel({
  children,
  className = '',
  subtle = false,
  delay = 0,
}: GlassPanelProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl ${subtle ? 'glass-panel-subtle' : 'glass-panel'} ${className}`}
    >
      {children}
    </motion.section>
  );
}
