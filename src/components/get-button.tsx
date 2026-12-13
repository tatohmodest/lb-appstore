"use client";

import { useState } from "react";
import { InstallSheet, type InstallableApp } from "./install-sheet";
import { PaidSheet } from "./paid-sheet";
import { REQUIRE_ACCOUNT } from "@/lib/config";
import { detectPlatform } from "@/lib/platform";
import { useClientValue } from "@/lib/use-client-value";
import { useLibrary } from "@/lib/library";
import { useMyAccess } from "@/lib/my-access";
import { cn } from "@/lib/utils";

type Props = {
  app: InstallableApp;
  size?: "sm" | "lg";
  /** Auto-open the sheet when the page URL has ?get=1 (QR codes, shared links). */
  autoOpen?: boolean;
  className?: string;
  tone?: "default" | "light";
  /** The server already knows this customer has the app (e.g. the dashboard). */
  granted?: boolean;
};

export function GetButton({ app, size = "sm", autoOpen, className, tone = "default", granted }: Props) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const platform = useClientValue(detectPlatform, "desktop");
  const fromLink = useClientValue(() => new URLSearchParams(window.location.search).get("get") === "1", false);
  const library = useLibrary();
  const myAccess = useMyAccess();
  const unlocked = !!app.paid && (!!granted || !!myAccess?.includes(app.slug));
  const owned = library.some((a) => a.slug === app.slug);
  const isOpen = open || (!!autoOpen && fromLink && !dismissed);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (owned && size === "sm" && app.url) {
      window.open(app.url, "_blank", "noopener");
      return;
    }
    setOpen(true);
  };

  const gated = app.paid || REQUIRE_ACCOUNT;
  const showPrice = !!app.paid && !owned && !unlocked && !!app.priceLabel;

  const button = (
      <button
        onClick={onClick}
        aria-label={`${owned || unlocked ? "Open" : "Get"} ${app.name}`}
        className={cn(
          "relative shrink-0 overflow-hidden font-bold tracking-wide transition active:scale-95",
          size === "sm" && "min-w-[72px] rounded-full px-3.5 py-[7px] text-[13px]",
          size === "lg" && "min-w-[120px] rounded-full px-7 py-2.5 text-[15px]",
          tone === "light"
            ? "bg-white/90 text-black backdrop-blur hover:bg-white"
            : "bg-surface-2 text-brand hover:bg-surface-3 dark:bg-surface-3 dark:hover:bg-white/15",
          size === "lg" && tone === "default" && "!bg-brand !text-white shadow-lg shadow-brand/30 hover:brightness-110",
          !showPrice && className,
        )}
      >
        {owned || unlocked ? "OPEN" : app.paid ? "GET NOW" : "GET"}
      </button>
  );

  return (
    <>
      {showPrice ? (
        <div className={cn("relative flex shrink-0 flex-col items-center gap-1", className)}>
          {button}
          <span className={cn("text-[11px] leading-none font-semibold whitespace-nowrap", tone === "light" ? "text-white/90" : "text-muted")}>{app.priceLabel}</span>
        </div>
      ) : (
        button
      )}
      {gated ? (
        <PaidSheet key={platform} app={app} open={isOpen} onClose={() => (setOpen(false), setDismissed(true))} platform={platform} />
      ) : (
        <InstallSheet key={platform} app={app} open={isOpen} onClose={() => (setOpen(false), setDismissed(true))} platform={platform} />
      )}
    </>
  );
}
