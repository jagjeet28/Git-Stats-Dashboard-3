import { useMemo } from "react";
import { Chart as C, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";
import { langColor } from "./components";
C.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export function LangChart({ totals }) {
  const e = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!e.length) return <p className="note">No language data available.</p>;
  const data = { labels: e.map((x) => x[0]), datasets: [{ data: e.map((x) => x[1]), backgroundColor: e.map((x) => langColor(x[0])), borderColor: "#0f141c", borderWidth: 2 }] };
  return <div className="chart-wrap"><Doughnut data={data} options={{ maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { color: "#c9d1d9", boxWidth: 10 } } } }} /></div>;
}

export function ActivityChart({ events }) {
  const data = useMemo(() => {
    const counts = {};
    for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); counts[d.toISOString().slice(0, 10)] = 0; }
    events.forEach((ev) => { const k = ev.created_at.slice(0, 10); if (k in counts) counts[k]++; });
    return { labels: Object.keys(counts).map((d) => d.slice(5)), datasets: [{ data: Object.values(counts), backgroundColor: "#3fb950", borderRadius: 3 }] };
  }, [events]);
  return <div className="chart-wrap"><Bar data={data} options={{ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: "#6e7681" }, grid: { display: false } }, y: { ticks: { color: "#6e7681", stepSize: 1 }, grid: { color: "#182029" } } } }} /></div>;
}

