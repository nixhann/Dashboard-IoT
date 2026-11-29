"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { ref, onValue, off } from "firebase/database";
import { database } from "@/lib/firebase";
import {
  Thermometer,
  Droplets,
  Sun,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Clock,
  Activity,
} from "lucide-react";
import type { SensorDataPoint } from "@/components/SensorChart";

// Dynamic import dengan ssr: false untuk mencegah Hydration Error pada komponen Chart
const SensorChart = dynamic(() => import("@/components/SensorChart"), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
      <div className="h-72 bg-white rounded-2xl border border-slate-200/80 p-5"></div>
      <div className="h-72 bg-white rounded-2xl border border-slate-200/80 p-5"></div>
    </div>
  ),
});

export default function DashboardPage() {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastUpdate, setLastUpdate] = useState<string>("-");

  // State data real-time sensor
  const [suhu, setSuhu] = useState<number>(0);
  const [kelembapan, setKelembapan] = useState<number>(0);
  const [cahaya, setCahaya] = useState<number>(0);
  const [kondisi, setKondisi] = useState<string>("Suhu normal");

  // State 10 data terakhir untuk grafik
  const [chartHistory, setChartHistory] = useState<SensorDataPoint[]>([]);

  // Pastikan render pertama client-side konsisten (Mencegah Hydration Error)
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Format waktu lokal (HH:mm:ss)
  const getFormattedTime = () => {
    const now = new Date();
    return now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // Client-Side Data Fetching dari Firebase Realtime Database
  useEffect(() => {
    if (!isMounted) return;

    const sensorRef = ref(database, "sensor_ruangan");
    const connectionRef = ref(database, ".info/connected");

    // Monitor koneksi client ke Firebase
    const unsubscribeConn = onValue(connectionRef, (snap) => {
      setIsConnected(snap.val() === true);
    });

    // Stream real-time node /sensor_ruangan
    const unsubscribeSensor = onValue(
      sensorRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          const currentSuhu = typeof val.suhu === "number" ? val.suhu : parseFloat(val.suhu) || 0;
          const currentHum = typeof val.kelembapan === "number" ? val.kelembapan : parseFloat(val.kelembapan) || 0;
          const currentLight = typeof val.cahaya === "number" ? val.cahaya : parseInt(val.cahaya) || 0;
          const currentKondisi = val.kondisi || (currentSuhu > 30 ? "Suhu panas" : "Suhu normal");

          setSuhu(currentSuhu);
          setKelembapan(currentHum);
          setCahaya(currentLight);
          setKondisi(currentKondisi);
          setIsConnected(true);

          const timeStr = getFormattedTime();
          setLastUpdate(timeStr);

          // Update riwayat grafik (hanya 10 data terakhir)
          setChartHistory((prev) => {
            const nextHistory = [...prev, { time: timeStr, suhu: currentSuhu, kelembapan: currentHum }];
            return nextHistory.slice(-10);
          });
        }
      },
      (error) => {
        console.error("Firebase Realtime Database Error:", error);
        setIsConnected(false);
      }
    );

    return () => {
      off(sensorRef);
      off(connectionRef);
      if (typeof unsubscribeSensor === "function") unsubscribeSensor();
      if (typeof unsubscribeConn === "function") unsubscribeConn();
    };
  }, [isMounted]);

  // Evaluasi batas suhu: <= 30 (Biru) vs > 30 (Merah)
  const isHot = suhu > 30;

  // Evaluasi label intensitas cahaya
  const getLightStatus = (lux: number) => {
    if (lux < 200) return "Gelap / Redup";
    if (lux < 600) return "Pencahayaan Cukup";
    return "Terang Benderang";
  };

  // Tampilkan skeleton/loading sederhana hingga komponen ter-mount di client
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Memuat Dashboard IoT...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Header dengan Indikator Status Koneksi (Live/Offline) */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Judul & Info Sensor */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Dashboard Monitoring IoT
                  </h1>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800">
                    ESP32
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Sensor DHT22 & LDR • Realtime DB: <code className="text-blue-600 font-mono">/sensor_ruangan</code>
                </p>
              </div>
            </div>

            {/* Indikator Status Koneksi & Jam Update */}
            <div className="flex items-center gap-3 self-end sm:self-auto">
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold shadow-xs transition-all ${
                  isConnected
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {isConnected ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Live</span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Offline</span>
                  </>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Pukul {lastUpdate}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Dynamic Warning Box: Warna Biru jika suhu <= 30, berubah Merah jika suhu > 30 */}
        <div
          className={`rounded-2xl p-5 border shadow-xs transition-all duration-300 ${
            isHot
              ? "bg-red-50/90 border-red-300 text-red-950 ring-2 ring-red-400/20"
              : "bg-blue-50/90 border-blue-200 text-blue-950"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className={`p-3 rounded-2xl ${
                  isHot
                    ? "bg-red-600 text-white shadow-md shadow-red-600/30 animate-pulse"
                    : "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                }`}
              >
                {isHot ? <AlertTriangle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold">
                    {isHot ? "Peringatan: Suhu Ruangan Panas!" : "Status Ruangan: Suhu Normal"}
                  </h2>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                      isHot ? "bg-red-200 text-red-900" : "bg-blue-200 text-blue-900"
                    }`}
                  >
                    {kondisi}
                  </span>
                </div>
                <p className="text-xs sm:text-sm mt-0.5 opacity-90">
                  {isHot
                    ? `Suhu saat ini tercatat ${suhu}°C (melebihi batas aman 30°C). Harap periksa pendingin atau ventilasi ruangan.`
                    : `Suhu saat ini ${suhu}°C berada dalam batas ideal (di bawah atau sama dengan 30°C).`}
                </p>
              </div>
            </div>

            <div className="text-right self-end sm:self-auto shrink-0">
              <span className="text-xs text-slate-500 block">Ambang Batas:</span>
              <span className="text-xs font-semibold text-slate-700">Maks. 30.0°C</span>
            </div>
          </div>
        </div>

        {/* Card Besar untuk Menampilkan Nilai Real-time Suhu, Kelembapan, dan Cahaya (lucide-react) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Suhu */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-28 h-28 bg-blue-50 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none group-hover:bg-blue-100 transition-colors"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Suhu Ruangan
              </span>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                <Thermometer className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                {suhu.toFixed(1)}
              </span>
              <span className="text-xl font-bold text-slate-500">°C</span>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Sensor DHT22</span>
              <span className={`font-semibold ${isHot ? "text-red-600" : "text-blue-600"}`}>
                {kondisi}
              </span>
            </div>
          </div>

          {/* Card 2: Kelembapan */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-28 h-28 bg-cyan-50 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none group-hover:bg-cyan-100 transition-colors"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Kelembapan Udara
              </span>
              <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center border border-cyan-100">
                <Droplets className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                {kelembapan.toFixed(1)}
              </span>
              <span className="text-xl font-bold text-slate-500">%</span>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Relatif (RH)</span>
              <span className="font-semibold text-cyan-600">
                {kelembapan < 40 ? "Kering" : kelembapan <= 70 ? "Optimal" : "Lembap"}
              </span>
            </div>
          </div>

          {/* Card 3: Cahaya (LDR) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-28 h-28 bg-amber-50 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none group-hover:bg-amber-100 transition-colors"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Intensitas Cahaya
              </span>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                <Sun className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                {cahaya}
              </span>
              <span className="text-xl font-bold text-slate-500">Lux</span>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Sensor LDR</span>
              <span className="font-semibold text-amber-600">{getLightStatus(cahaya)}</span>
            </div>
          </div>
        </div>

        {/* Section Grafik Real-time (2 Line Chart Berdampingan) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Visualisasi Real-time Sensor</h2>
              <p className="text-xs text-slate-500">
                Grafik Suhu & Kelembapan menyimpan 10 titik data terakhir dari real-time stream
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Activity className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
              <span>Realtime Stream</span>
            </div>
          </div>

          {/* Memanggil komponen SensorChart */}
          <SensorChart data={chartHistory} />
        </section>

        {/* Footer */}
        <footer className="pt-6 border-t border-slate-200 text-center text-xs text-slate-400">
          <p>
            Dashboard Web Monitoring IoT • Next.js App Router, Tailwind CSS, Firebase Realtime Database & Chart.js
          </p>
        </footer>
      </main>
    </div>
  );
}
