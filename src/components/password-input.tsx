"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useT } from "./i18n-provider";
import { cx } from "./ui";

/** A password box that can be read back, and that warns about Caps Lock:
 * three wrong passwords lock the account (FR-05). */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const checkCapsLock = (event: React.KeyboardEvent) => setCapsLock(event.getModifierState("CapsLock"));
  const Icon = visible ? EyeOff : Eye;
  return (
    <>
      <div className="relative">
        <input
          {...props}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          onBlur={() => setCapsLock(false)}
          className={cx(className, "pr-11")}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={t("Show password")}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-slate-500 hover:text-ink-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
        >
          <Icon aria-hidden className="size-4" />
        </button>
      </div>
      <p role="status" className={cx("text-xs font-medium text-amber-800", !capsLock && "sr-only")}>
        {capsLock && t("Caps Lock is on.")}
      </p>
    </>
  );
}
