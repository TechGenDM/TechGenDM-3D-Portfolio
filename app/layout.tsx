import type { Metadata, Viewport } from "next";
import { Orbitron, Saira } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import CustomCursor from "@/components/CustomCursor";
import WorldMount, { BlueprintMount } from "@/components/world/WorldMount";

const saira = Saira({
  subsets: ["latin"],
  variable: "--font-saira",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-orbitron"
});

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-eta-eight-30.vercel.app"),
  title: "Devasish Mishra (TechGen_DM) | Portfolio",
  description: "Portfolio of Devasish Mishra (TechGenDM), Full Stack Developer & AI Enthusiast.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png" },
    ],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Devasish Mishra (TechGen_DM) | Portfolio",
    description: "Portfolio of Devasish Mishra (TechGenDM), Full Stack Developer & AI Enthusiast.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "TechGen_DM Portfolio",
      },
    ],
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070A14",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${saira.variable} ${orbitron.variable}`}>
      <body>
        <WorldMount />
        <Navbar />
        <PageTransition>
          <main>{children}</main>
        </PageTransition>
        <BlueprintMount />
        <CustomCursor />
      </body>
    </html>
  );
}
