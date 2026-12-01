import type { Metadata, Viewport } from "next";
import "./globals.css";
import React from "react";
import { MantineProvider, createTheme } from "@mantine/core";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";

const theme = createTheme({
  fontFamily: "system-ui, sans-serif",
  primaryColor: "cyan",
});

export const metadata: Metadata = {
  title: "Wildwoodrose",
  description: "Wildwoodrose",
  applicationName: "Wildwoodrose",
  // iOS "Add to Home Screen": open full screen with no Safari bars.
  // Renders apple-mobile-web-app-capable, -status-bar-style and -title meta tags.
  appleWebApp: {
    capable: true,
    title: "Wildwoodrose",
    // "black" keeps a solid bar above the page. "black-translucent" would let pages draw
    // under the clock/notch, but they would then need safe-area padding.
    statusBarStyle: "black",
  },
  // Next.js renders appleWebApp.capable as the newer "mobile-web-app-capable" tag only.
  // Older iOS versions still look for the Apple-prefixed one, so add it explicitly.
  other: { "apple-mobile-web-app-capable": "yes" },
  icons: {
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MantineProvider theme={theme}>
          {children}
        </MantineProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}