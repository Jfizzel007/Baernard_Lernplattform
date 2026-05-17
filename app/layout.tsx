import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { AppChrome } from "@/components/shared/AppChrome";

export const metadata: Metadata = {
  title: "Bärnard — English at your level",
  description:
    "A personal English learning app: AI conversation, spaced-repetition vocab, and audio practice across CEFR A1–C2.",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="cyberpunk" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_THEME }} />
      </head>
      <body className="min-h-screen bg-background font-sans">
        <ToastProvider>
          <AppChrome>{children}</AppChrome>
        </ToastProvider>
      </body>
    </html>
  );
}
