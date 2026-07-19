import type { Metadata } from "next";
import "./globals.css";
import React from "react";
import { MantineProvider, createTheme } from "@mantine/core";

const theme = createTheme({
  fontFamily: "system-ui, sans-serif",
  primaryColor: "cyan",
});

export const metadata: Metadata = {
  title: "Wildwoodrose",
  description: "Wildwoodrose",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MantineProvider theme={theme}>
          {children}
        </MantineProvider>
      </body>
    </html>
  );
}