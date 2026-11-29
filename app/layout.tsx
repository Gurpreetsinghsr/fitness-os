import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Fitness OS", description: "Your personal training, nutrition and recovery operating system.", applicationName: "Fitness OS", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#090d0c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
