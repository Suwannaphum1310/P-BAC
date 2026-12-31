import { studentRecoveryCode } from './utils/recoveryEntry';
import { stripBase } from './utils/basePath';
import { ThemeProvider } from './contexts/ThemeContext';
import React from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

// Automatically register and update the PWA Service Worker for web browsers only
// (Desktop Electron .exe and Android Capacitor .apk use AppUpdateDialog + native installers instead).
const isNativeContainer =
  typeof window !== "undefined" &&
  (window.location.protocol === "file:" ||
    Boolean(window.electronAPI) ||
    Capacitor.isNativePlatform());

if (!isNativeContainer) {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        // Periodically check for updates every hour when app stays open
        setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      }
    },
  });
}

const entry = stripBase(location.pathname).replace(/\/$/, '');
const recovery = entry === '/login/forgot-password' || entry === '/login/reset-password';
const StudentRecovery = React.lazy(() => import('./pages/auth/StudentRecovery'));
const StaffRecovery = React.lazy(() => import('./pages/auth/StaffRecovery'));

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {recovery || studentRecoveryCode ? (
      <ThemeProvider>
        <React.Suspense fallback={<p role="status">กำลังโหลด…</p>}>
          {studentRecoveryCode ? (
            <main className="min-h-screen bg-background text-foreground grid place-items-center p-4">
              <section className="w-full max-w-md rounded-2xl border bg-card p-6">
                <h1 className="text-xl font-bold mb-5">ตั้งรหัสผ่านใหม่สำหรับนักศึกษา</h1>
                <StudentRecovery code={studentRecoveryCode} />
              </section>
            </main>
          ) : <StaffRecovery reset={entry === '/login/reset-password'} />}
        </React.Suspense>
      </ThemeProvider>
    ) : <App />}
  </React.StrictMode>
);
