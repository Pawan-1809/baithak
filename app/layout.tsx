import type { Metadata, Viewport } from "next";
import "./globals.css";

const description =
  "A video room with a shared whiteboard and minutes that write themselves.";

export const metadata: Metadata = {
  title: "Cove",
  description,
  applicationName: "Cove",
  openGraph: {
    title: "Cove",
    description,
    siteName: "Cove",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Cove",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0e0d0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
