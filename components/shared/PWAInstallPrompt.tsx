"use client";

import { useEffect, useState } from "react";
import { Download, X, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

/**
 * Floating banner that nudges visitors to install Bärnard as a PWA.
 *
 * Three code paths depending on what the browser supports:
 *   - Android Chrome / Edge / Samsung Internet: fires
 *     `beforeinstallprompt`; we capture it and trigger the native
 *     install dialog when the user taps the button.
 *   - iOS Safari: no native API exists. Instead we detect iOS Safari
 *     and show step-by-step instructions for the manual "Add to Home
 *     Screen" via the share sheet.
 *   - Desktop / unsupported browsers / already installed: render nothing.
 *
 * Once dismissed, we set a localStorage flag so the banner doesn't
 * re-pester on every page load.
 */

const DISMISSED_KEY = "baernard-pwa-install-dismissed";

// Standard interface for the deferred event. TypeScript doesn't ship
// this type by default because it's a non-standard Chromium extension.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  // Treat iPadOS-on-desktop-mode as iOS too.
  const isIpadDesktop = navigator.maxTouchPoints > 1 && /Macintosh/.test(ua);
  if (!isIos && !isIpadDesktop) return false;
  // Exclude WKWebView wrappers (Chrome iOS / etc.) — only stock Safari
  // has the "Add to Home Screen" share sheet entry.
  return !/CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/.test(ua);
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS-specific flag set when launched from the home screen.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isMobile(): boolean {
  if (typeof window === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent);
}

export function PWAInstallPrompt() {
  const t = useT();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (isStandalone()) return; // already installed
    if (localStorage.getItem(DISMISSED_KEY)) return; // user said no
    // Only show on mobile — desktop installs are nichey and the banner
    // would just be in the way.
    if (!isMobile()) return;

    // Show banner immediately with a fallback hint. If Chrome later fires
    // `beforeinstallprompt`, the button upgrades to the native dialog
    // automatically. The previous version waited for the event and
    // therefore showed nothing on visits where Chrome's engagement
    // heuristics decided the user hadn't "earned" the prompt yet.
    setVisible(true);
    if (isIosSafari()) setIosHint(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      localStorage.setItem(DISMISSED_KEY, "1");
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-lg border bg-card shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4">
      <div className="flex items-start gap-3 p-4">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="flex-1 space-y-2 text-sm">
          <div className="font-semibold">{t.pwaInstall.title}</div>
          {deferredPrompt ? (
            <p className="text-xs text-muted-foreground">
              {t.pwaInstall.bodyAndroid}
            </p>
          ) : iosHint ? (
            <p className="text-xs text-muted-foreground">
              {t.pwaInstall.bodyIos}{" "}
              <Share className="inline h-3 w-3" />{" "}
              {t.pwaInstall.bodyIosSteps}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t.pwaInstall.bodyAndroidFallback}
            </p>
          )}
          {deferredPrompt && (
            <Button size="sm" onClick={install}>
              <Download className="h-3.5 w-3.5" />
              {t.pwaInstall.installBtn}
            </Button>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label={t.pwaInstall.dismiss}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
