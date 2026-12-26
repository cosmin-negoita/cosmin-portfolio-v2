import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  metadataBase: new URL("https://cosmin.design"),
  title: "Cosmin Negoita — Designer & Developer",
  description: "Explore selected projects by Cosmin Negoita, designer and developer based in Craiova, Romania.",
  icons: {
    icon: [
      { url: "/design/favicon-on-light.svg", type: "image/svg+xml", media: "(prefers-color-scheme: light)" },
      { url: "/design/favicon-on-dark.svg", type: "image/svg+xml", media: "(prefers-color-scheme: dark)" },
    ],
  },
  openGraph: {
    type: "website",
    images: [{ url: "/design/og-cosmin.png", width: 1200, height: 630, alt: "Cosmin Negoita portfolio" }],
  },
  twitter: { card: "summary_large_image" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteShell>{children}</SiteShell></body></html>;
}
