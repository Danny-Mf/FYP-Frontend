"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "./i18n-provider";
import { buttonClass } from "./ui";

/** Read a barcode or QR code with the phone or tablet camera (SRS 5.2).
 * USB and Bluetooth scanners need nothing special: they type into the field. */
export function CameraScanner({ onCode, label }: { onCode: (code: string) => void; label?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(undefined, video.current!, (result) => {
          if (result && !cancelled) {
            cancelled = true;
            controls.stop();
            setOpen(false);
            onCode(result.getText());
          }
        });
        stop = () => controls.stop();
      } catch {
        setError(t("The camera could not be opened. Allow camera access, or type the code."));
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [open, onCode, t]);

  return (
    <>
      <button type="button" onClick={() => { setError(undefined); setOpen(true); }} className={buttonClass("secondary")} aria-label={label ?? t("Scan with camera")}>
        <Camera className="size-4" />
        <span className="hidden sm:inline">{label ?? t("Camera")}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/70 p-4" role="dialog" aria-modal="true" aria-label={t("Scan with camera")}>
          <div className="w-full max-w-md space-y-3 rounded-xl bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{t("Point the camera at the barcode")}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("Close")} className="rounded p-1 hover:bg-slate-100"><X className="size-5" /></button>
            </div>
            <video ref={video} className="aspect-video w-full rounded-lg bg-black" muted playsInline />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>
        </div>
      )}
    </>
  );
}
