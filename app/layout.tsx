import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { AppChrome } from "@/components/shared/AppChrome";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Bärnard — English at your level",
  description:
    "A personal English learning app: AI conversation, spaced-repetition vocab, and audio practice across CEFR A1–C2.",
  // PWA: icons + apple-specific meta. The /manifest.webmanifest itself
  // is emitted by app/manifest.ts and auto-linked by Next.js.
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "Bärnard",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  // Theme colour controls the Android browser chrome tint and the
  // iOS Safari status-bar background once installed.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf4e6" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a14" },
  ],
  // Prevents iOS from zooming the page on tap-focus into inputs,
  // which the keyboard kicks off otherwise.
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// Runs before React hydrates. Reads the persisted Zustand state from
// localStorage and applies the theme to <html> so there is no FOUC.
const NO_FLASH_THEME = `
(function () {
  try {
    var raw = localStorage.getItem('fluentpath-user');
    var theme = 'cyberpunk';
    var allowed = ['vibrant', 'paper', 'sunset', 'forest', 'galaxy', 'cyberpunk'];
    if (raw) {
      var parsed = JSON.parse(raw);
      var t = parsed && parsed.state && parsed.state.theme;
      if (allowed.indexOf(t) !== -1) theme = t;
    }
    var root = document.documentElement;
    root.dataset.theme = theme;
    if (theme === 'galaxy' || theme === 'cyberpunk') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.dataset.theme = 'cyberpunk';
    document.documentElement.classList.add('dark');
  }
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Resolve auth once at the layout level. AppChrome needs this to decide
  // whether `/` is the bare-layout landing page (anonymous) or the
  // wrapped-in-chrome dashboard (signed-in user).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Per-request CSP nonce minted by middleware.ts — without it the strict
  // script-src would block this inline no-flash theme script.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="de" data-theme="cyberpunk" className="dark" suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          // Browsers blank the nonce attribute after load, so the client-side
          // value never matches the server one.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans">
        <ToastProvider>
          <AppChrome signedIn={!!user} userId={user?.id ?? null}>{children}</AppChrome>
        </ToastProvider>
      </body>
    </html>
  );
}
