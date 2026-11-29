import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IoT Room Monitoring - ESP32 & Firebase",
  description: "Real-time IoT Room Environmental Monitoring Dashboard (DHT22 & LDR)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
