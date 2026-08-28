'use client';

import axios from 'axios';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// 统一设置 Axios 全局基础请求地址
axios.defaults.baseURL = 'http://118.178.233.79:8080';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}