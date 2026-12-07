import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fitness OS",
  description: "Your personal training, nutrition and recovery operating system.",
  applicationName: "Fitness OS",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Fitness OS", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#090d0c", width: "device-width", initialScale: 1 };

const isDevBranchPreview = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "dev";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={isDevBranchPreview ? "dev-preview-theme" : undefined}>
    {isDevBranchPreview && <div className="dev-environment-banner">DEV ENVIRONMENT · INTERNAL PREVIEW · NOT PRODUCTION</div>}
    {children}
  </body></html>;
}
