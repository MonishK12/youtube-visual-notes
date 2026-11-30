import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TubeNotes Studio — Visual AI Notes from YouTube Videos",
  description:
    "Generate structured, context-rich study notes from any YouTube video with extracted keyframes, Mermaid diagrams, and interactive data graphs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-indigo-500/30 selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}
