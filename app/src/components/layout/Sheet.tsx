import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { duration, ease, sheet, utilityFade } from "../../design/motion";
import { useWide } from "../../lib/useWide";
import { IconButton } from "../ui/IconButton";
import styles from "./Sheet.module.css";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Close button next to the title (sheets without a Cancel/Done action). */
  closeButton?: boolean;
  /** Small picture before the title (card thumbnail). */
  media?: ReactNode;
  children: ReactNode;
};

// Drag-to-dismiss: past a quarter of the sheet or a quick flick down.
const CLOSE_VELOCITY = 500;

/**
 * Bottom sheet on phone, centred dialog from 600 px. Closes three ways with the same curve:
 * tap outside, drag down (phone), explicit action. Escape closes; focus stays inside while open.
 */
export function Sheet({ open, onClose, title, subtitle, closeButton, media, children }: SheetProps) {
  const wide = useWide();
  return createPortal(
    <AnimatePresence>
      {open && <SheetBody key="sheet" wide={wide} onClose={onClose} title={title} subtitle={subtitle} closeButton={closeButton} media={media}>{children}</SheetBody>}
    </AnimatePresence>,
    document.body,
  );
}

function SheetBody({ wide, onClose, title, subtitle, closeButton, media, children }: Omit<SheetProps, "open"> & { wide: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
    if (e.key !== "Tab" || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")];
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const height = ref.current?.offsetHeight ?? 0;
    if (info.offset.y > height / 4 || info.velocity.y > CLOSE_VELOCITY) onClose();
  };

  return (
    <div className={styles.layer}>
      <motion.div
        className={styles.dim}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: duration.sheetIn, ease: ease.enter } }}
        exit={{ opacity: 0, transition: { duration: duration.sheetOut, ease: ease.emphasized } }}
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={wide ? styles.dialog : styles.sheet}
        variants={wide ? utilityFade : sheet}
        initial="initial"
        animate="animate"
        exit="exit"
        drag={wide ? false : "y"}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={onDragEnd}
        onKeyDown={onKeyDown}
      >
        {!wide && (
          <div className={styles.grabberRow} aria-hidden="true">
            <span className={styles.grabber} />
          </div>
        )}
        <div className={styles.header}>
          {media}
          <div className={styles.titles}>
            <h2 id={titleId} className="t-title-m">
              {title}
            </h2>
            {subtitle && <p className={`${styles.subtitle} t-body-xs`}>{subtitle}</p>}
          </div>
          {closeButton && <IconButton icon="close" label="Close" variant="solid" onPress={onClose} />}
        </div>
        {children}
      </motion.div>
    </div>
  );
}
