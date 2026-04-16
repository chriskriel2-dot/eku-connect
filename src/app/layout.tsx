import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "EKU Connect - ANC Ekurhuleni",
  description:
    "Voter mobilization and community engagement platform for ANC Ekurhuleni region. Manage voters, volunteers, SMS campaigns, and social media outreach.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", inter.variable)}>
      <body className={cn(inter.variable, "antialiased")}>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
