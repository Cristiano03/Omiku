import { motion } from "motion/react";
import { duration, ease } from "../../design/motion";
import { PriceSource } from "./PriceSource";
import s from "./bits.module.css";

/** Usage meter in Settings: label, "7 of 10", bar. Never mention plans. */
export function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  return (
    <div className={s.meter}>
      <div className={`${s.between} t-body-s`}>
        <span>{label}</span>
        <span className={s.muted}>
          {used} of {limit}
        </span>
      </div>
      <div className={s.track} role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit}>
        <div className={s.bar} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
      </div>
    </div>
  );
}

type ProgressSummaryProps = { title: string; value: number; meta: string; priceSource?: boolean };

/** Title, progress bar (animates on mount), one meta line. value is 0–1. */
export function ProgressSummary({ title, value, meta, priceSource }: ProgressSummaryProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className={`${s.card} ${s.gap8}`}>
      <span className="t-subtitle-m">{title}</span>
      <div className={s.track} role="progressbar" aria-label={title} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className={s.bar}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: duration.base, ease: ease.standard }}
        />
      </div>
      <div className={`${s.metaRow} t-body-s`}>
        <span className={s.muted}>{meta}</span>
        {priceSource && <PriceSource />}
      </div>
    </div>
  );
}

/** Headline result card: big count + one meta line. */
export function SummaryCard({ title, meta }: { title: string; meta: string }) {
  return (
    <div className={`${s.card} ${s.gap4}`}>
      <span className="t-title-s">{title}</span>
      <span className={`${s.muted} t-body-s`}>{meta}</span>
    </div>
  );
}
