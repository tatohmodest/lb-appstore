"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Copy, LogOut } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { refreshMyAccess } from "@/lib/my-access";

export function AuthPanel() {
  const router = useRouter();
  return <AuthForm onDone={() => (refreshMyAccess(), router.refresh())} />;
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        refreshMyAccess();
        router.refresh();
      }}
      className="flex items-center gap-1.5 rounded-full bg-surface-2 px-4 py-2 text-sm font-medium"
    >
      <LogOut className="size-4" /> Sign out
    </button>
  );
}

export function CopyLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = () => `${window.location.origin}/?ref=${code}`;
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(link());
        } catch {
          window.prompt("Copy your invite link", link());
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-bg"
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy invite link"}
    </button>
  );
}
