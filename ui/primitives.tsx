"use client";
import { useLanguage } from "./language";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogClose,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@ui-sdk/react/alert-dialog";
import { X } from "lucide-react";
import s from "../features/review/trace.module.css";
export { notice, Brand } from "./Brand";
export function ConfirmDecision({
  title,
  description,
  label,
  children,
  onConfirm,
  className,
  disabled,
  primary,
  warning,
}: {
  title: string;
  description: string;
  label: string;
  children: ReactNode;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
  primary?: boolean;
  warning?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <AlertDialog
      onOpenChange={(open, detail) => {
        if (!open && detail.returnValue === "confirm") onConfirm();
      }}
    >
      <AlertDialogTrigger disabled={disabled} className={className || s.btn}>
        {children}
      </AlertDialogTrigger>
      {/* Keep pointer focus in the confirmation, even over a parent sheet. */}
      <AlertDialogBackdrop
        className={s.shade}
        onPointerDown={(event) => event.preventDefault()}
      />
      <AlertDialogContent className={s.alert}>
        <AlertDialogTitle data-severity={warning ? "warning" : undefined}>
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <div className={s.actions}>
          <AlertDialogClose className={s.btn}>{t("Cancel")}</AlertDialogClose>
          <AlertDialogClose
            className={primary ? s.primary : s.solid}
            value="confirm"
          >
            {label}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
// The native backdrop retargets pointer events to the dialog itself.
// Check both ends of a gesture so selecting text across an edge is safe.
function onBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } =
    event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < left ||
    event.clientX >= right ||
    event.clientY < top ||
    event.clientY >= bottom
  );
}
export function Sheet({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  drawer?: boolean;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      closedby="any"
      onPointerDown={(event) => {
        if (!("closedBy" in HTMLDialogElement.prototype))
          startedOutside.current =
            event.isPrimary && event.button === 0 && onBackdrop(event);
      }}
      onPointerCancel={() => {
        startedOutside.current = false;
      }}
      onClick={(event) => {
        const dismiss =
          startedOutside.current && event.detail > 0 && onBackdrop(event);
        startedOutside.current = false;
        if (dismiss) close();
      }}
      aria-label={title}
      className={drawer ? s.drawer : s.sheet}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className={s.head}>
        <h2>{title}</h2>
        <button aria-label={t("Close")} className={s.icon} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
