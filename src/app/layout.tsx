import "./globals.css";
import ToasterClient from "./components/ToasterClient";
import type { Metadata, Viewport } from "next";
import { AuthProvider } from "./hooks/useSupabaseAuth"; 

export const metadata: Metadata = {
  title: {
    default: "Food expiry tracker ",
    template: "%s | Expiry tracker",
  },
  description: "A community-based app to track food expiry and reduce waste.",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <head />
      <body className="font-sans bg-gray-50 text-gray-800">
        <AuthProvider>
          {children}
          
          {process.env.NODE_ENV !== 'production' && (
            <div style={{position: 'fixed', right: 12, bottom: 12, background: '#111827', color: '#fff', padding: '8px 12px', borderRadius: 8, zIndex: 9999, fontSize: 12}}>
              Supabase URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL : 'NOT SET'}
            </div>
          )}
          <ToasterClient />
        </AuthProvider>
      </body>
    </html>
  );
}