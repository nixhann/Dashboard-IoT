"use client";

import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { Thermometer, Droplets, Activity } from "lucide-react";

// Registrasi Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export interface SensorDataPoint {
  time: string;
  suhu: number;
  kelembapan: number;
}

interface SensorChartProps {
  data: SensorDataPoint[];
}

export default function SensorChart({ data }: SensorChartProps) {
  // Aturan: Grafik hanya menyimpan 10 data terakhir dari real-time stream agar tidak menumpuk
  const recentData = data.slice(-10);

  // Sumbu X: Waktu
  const labels = recentData.length > 0 ? recentData.map((d) => d.time) : ["-"];

  // Data Suhu
  const suhuValues = recentData.length > 0 ? recentData.map((d) => d.suhu) : [0];

  // Data Kelembapan
  const kelembapanValues = recentData.length > 0 ? recentData.map((d) => d.kelembapan) : [0];

  // 1. Grafik Suhu (Garis Biru)
  const suhuChartData = {
    labels,
    datasets: [
      {
        label: "Suhu (°C)",
        data: suhuValues,
        borderColor: "#2563eb", // Garis Biru (blue-600)
        backgroundColor: "rgba(37, 99, 235, 0.12)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointBackgroundColor: "#1d4ed8",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  // 2. Grafik Kelembapan (Garis Cyan)
  const kelembapanChartData = {
    labels,
    datasets: [
      {
        label: "Kelembapan (%)",
        data: kelembapanValues,
        borderColor: "#06b6d4", // Garis Cyan (cyan-500)
        backgroundColor: "rgba(6, 182, 212, 0.12)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointBackgroundColor: "#0891b2",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const createOptions = (unit: string): ChartOptions<"line"> => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#0f172a",
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (context) => ` ${context.dataset.label}: ${context.parsed.y} ${unit}`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#64748b",
          font: { size: 11 },
          maxRotation: 0,
        },
      },
      y: {
        grid: {
          color: "#f1f5f9",
        },
        ticks: {
          color: "#64748b",
          font: { size: 11 },
          callback: (value) => `${value} ${unit}`,
        },
      },
    },
    animation: {
      duration: 300,
    },
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Grafik Suhu (Garis Biru) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Thermometer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-800">Grafik Suhu</h3>
              <p className="text-xs text-slate-500">10 data terakhir dari stream real-time</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium">
            <Activity className="w-3.5 h-3.5 animate-pulse text-blue-600" />
            <span>Garis Biru</span>
          </div>
        </div>

        <div className="h-64 w-full">
          <Line data={suhuChartData} options={createOptions("°C")} />
        </div>
      </div>

      {/* Grafik Kelembapan (Garis Cyan) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-800">Grafik Kelembapan</h3>
              <p className="text-xs text-slate-500">10 data terakhir dari stream real-time</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-medium">
            <Activity className="w-3.5 h-3.5 animate-pulse text-cyan-600" />
            <span>Garis Cyan</span>
          </div>
        </div>

        <div className="h-64 w-full">
          <Line data={kelembapanChartData} options={createOptions("%")} />
        </div>
      </div>
    </div>
  );
}
