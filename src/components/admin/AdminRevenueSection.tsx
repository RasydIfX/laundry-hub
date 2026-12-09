"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  BarChart3,
  RefreshCw,
  Check,
} from "lucide-react";
import {
  AdminReportData,
  exportRevenueToExcel,
  exportRevenueToPdf,
} from "@/lib/report-export";

interface AdminRevenueSectionProps {
  report: AdminReportData | null;
  startDate: string;
  endDate: string;
  activePreset: "day" | "7d" | "month" | "30d" | "custom";
  isLoading: boolean;
  token?: string | null;
  onExportLogged?: () => void;
  onApplyPreset: (preset: "day" | "7d" | "month" | "30d") => void;
  onApplyCustomRange: (start: string, end: string) => void;
}

export default function AdminRevenueSection({
  report,
  startDate,
  endDate,
  activePreset,
  isLoading,
  token,
  onExportLogged,
  onApplyPreset,
  onApplyCustomRange,
}: AdminRevenueSectionProps) {
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Keep local date inputs synced when server/preset updates startDate or endDate
  useEffect(() => {
    setDraftStart(startDate);
  }, [startDate]);

  useEffect(() => {
    setDraftEnd(endDate);
  }, [endDate]);

  const hasUnappliedChanges =
    Boolean(draftStart && draftEnd) && (draftStart !== startDate || draftEnd !== endDate);

  const series = useMemo(() => report?.chart_series ?? [], [report]);

  const maxRevenue = useMemo(() => {
    const rawMax = Math.max(0, ...series.map((s) => s.revenue));
    if (rawMax === 0) return 100000;
    // Nice rounded ceiling for clean Y-axis ticks
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil(rawMax / magnitude) * magnitude;
  }, [series]);

  const peakPoint = useMemo(() => {
    if (series.length === 0) return null;
    return series.reduce((best, cur) => (cur.revenue > best.revenue ? cur : best), series[0]);
  }, [series]);

  const activeAvg = useMemo(() => {
    if (!report || series.length === 0) return 0;
    return Math.round(report.revenue.total / series.length);
  }, [report, series.length]);

  const logClientExport = (action: "REPORT_EXPORT_EXCEL" | "REPORT_EXPORT_PDF", formatLabel: string) => {
    if (!token || !report) return;
    fetch("/api/activity-logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action,
        entity_type: "report",
        entity_id: `${report.period_start}_${report.period_end}`,
        description: `Admin mengunduh laporan pendapatan format ${formatLabel} untuk periode ${report.period_start} s/d ${report.period_end} (Total: Rp ${report.revenue.total.toLocaleString("id-ID")}, ${report.revenue.order_count} transaksi).`,
        metadata: {
          format: formatLabel,
          periode_mulai: report.period_start,
          periode_selesai: report.period_end,
          total_pendapatan: report.revenue.total,
          jumlah_transaksi: report.revenue.order_count,
        },
      }),
    })
      .then(() => onExportLogged?.())
      .catch(() => {});
  };

  const handleExportExcel = () => {
    if (!report) return;
    exportRevenueToExcel(report);
    logClientExport("REPORT_EXPORT_EXCEL", "Excel (.xlsx)");
    setExportStatus("Excel (.xlsx) berhasil diunduh");
    setTimeout(() => setExportStatus(null), 2500);
  };

  const handleExportPdf = () => {
    if (!report) return;
    exportRevenueToPdf(report);
    logClientExport("REPORT_EXPORT_PDF", "PDF (.pdf)");
    setExportStatus("PDF (.pdf) berhasil diunduh");
    setTimeout(() => setExportStatus(null), 2500);
  };

  const formatYAxis = (val: number) => {
    if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)}jt`;
    if (val >= 1_000) return `Rp ${Math.round(val / 1_000)}rb`;
    return `Rp ${val}`;
  };

  const periodHeading =
    activePreset === "month"
      ? "PENDAPATAN BULAN INI"
      : activePreset === "day"
      ? "PENDAPATAN HARI INI"
      : activePreset === "7d"
      ? "PENDAPATAN 7 HARI TERAKHIR"
      : activePreset === "30d"
      ? "PENDAPATAN 30 HARI TERAKHIR"
      : "PENDAPATAN PERIODE TERPILIH";

  // SVG coordinate calculations for Line Chart
  const svgW = 720;
  const svgH = 220;
  const padL = 68;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const linePoints = useMemo(() => {
    if (series.length === 0) return [];
    return series.map((pt, idx) => {
      const x =
        series.length === 1
          ? padL + plotW / 2
          : padL + (idx / (series.length - 1)) * plotW;
      const y = padT + plotH - (pt.revenue / maxRevenue) * plotH;
      const yPaid = padT + plotH - (pt.paid_revenue / maxRevenue) * plotH;
      return { x, y, yPaid, pt, idx };
    });
  }, [series, maxRevenue, plotW, plotH]);

  const linePath = useMemo(() => {
    if (linePoints.length === 0) return "";
    return linePoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  }, [linePoints]);

  const areaPath = useMemo(() => {
    if (linePoints.length === 0) return "";
    const baseY = padT + plotH;
    return `${linePath} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${baseY} L ${linePoints[0].x.toFixed(1)} ${baseY} Z`;
  }, [linePoints, linePath, plotH]);

  const hoveredPoint = hoveredIdx !== null && series[hoveredIdx] ? series[hoveredIdx] : null;

  return (
    <div className="space-y-4">
      {/* Filter Tanggal & Tombol Export */}
      <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Presets */}
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-[#64748b] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>FILTER PERIODE PENDAPATAN</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "day", label: "Hari Ini" },
                  { id: "7d", label: "7 Hari" },
                  { id: "month", label: "Bulan Ini" },
                  { id: "30d", label: "30 Hari" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onApplyPreset(p.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activePreset === p.id
                      ? "bg-[#0f172a] text-white shadow-xs"
                      : "bg-[#f8f8f6] text-[#475569] border border-[#e2e2dc] hover:bg-[#f0f0ec]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Date Range Picker */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftStart || !draftEnd) return;
              const s = draftStart <= draftEnd ? draftStart : draftEnd;
              const end = draftStart <= draftEnd ? draftEnd : draftStart;
              setDraftStart(s);
              setDraftEnd(end);
              onApplyCustomRange(s, end);
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <div>
              <label className="block font-mono text-[10px] text-[#64748b] uppercase mb-1">
                Dari Tanggal
              </label>
              <input
                type="date"
                value={draftStart}
                onChange={(e) => setDraftStart(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] bg-[#f8f8f6] text-xs font-mono text-[#0f172a] focus:outline-none focus:border-[#0f172a]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] text-[#64748b] uppercase mb-1">
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={draftEnd}
                onChange={(e) => setDraftEnd(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] bg-[#f8f8f6] text-xs font-mono text-[#0f172a] focus:outline-none focus:border-[#0f172a]"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !draftStart || !draftEnd}
              className={`btn-press px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold flex items-center gap-1.5 h-[34px] disabled:opacity-50 transition-all ${
                hasUnappliedChanges
                  ? "bg-sky-700 hover:bg-sky-800 ring-2 ring-sky-300"
                  : "bg-[#0f172a] hover:bg-[#1e293b]"
              }`}
            >
              {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Terapkan</span>
            </button>
          </form>
        </div>

        {/* Export Actions Bar */}
        <div className="pt-3 border-t border-[#f0f0ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#64748b] font-mono">
            Menampilkan data:{" "}
            <strong className="text-[#0f172a]">
              {report?.period_start || startDate} s/d {report?.period_end || endDate}
            </strong>{" "}
            ({report?.revenue?.order_count ?? 0} transaksi)
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {exportStatus && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {exportStatus}
              </span>
            )}
            <button
              type="button"
              disabled={!report || isLoading}
              onClick={handleExportExcel}
              className="btn-press px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              disabled={!report || isLoading}
              onClick={handleExportPdf}
              className="btn-press px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <FileText className="w-4 h-4" />
              <span>Export PDF (.pdf)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grafik Pendapatan & Breakdown */}
      <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="font-mono text-[11px] text-[#64748b] uppercase tracking-wider block">
              {periodHeading}
            </span>
            <div className="flex flex-wrap items-baseline gap-3">
              <h3 className="text-2xl sm:text-3xl font-bold font-mono text-[#0f172a]">
                Rp {(report?.revenue?.total ?? 0).toLocaleString("id-ID")}
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                Lunas: Rp {(report?.revenue?.paid_total ?? 0).toLocaleString("id-ID")}
              </span>
              {(report?.revenue?.unpaid_total ?? 0) > 0 && (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  Pending: Rp {(report?.revenue?.unpaid_total ?? 0).toLocaleString("id-ID")}
                </span>
              )}
            </div>
          </div>

          {/* Chart Mode Switcher */}
          <div className="flex items-center gap-1 bg-[#f8f8f6] p-1 rounded-lg border border-[#e2e2dc] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                chartType === "bar"
                  ? "bg-white text-[#0f172a] shadow-xs font-semibold"
                  : "text-[#64748b] hover:text-[#0f172a]"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Batang</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                chartType === "line"
                  ? "bg-white text-[#0f172a] shadow-xs font-semibold"
                  : "text-[#64748b] hover:text-[#0f172a]"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Garis</span>
            </button>
          </div>
        </div>

        {/* Sub-stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#f8f8f6] border border-[#e6e6e2]">
            <span className="font-mono text-[10px] text-[#64748b] uppercase block">RATA-RATA / ORDER</span>
            <strong className="font-mono text-sm text-[#0f172a]">
              Rp {(report?.revenue?.avg_order ?? 0).toLocaleString("id-ID")}
            </strong>
          </div>
          <div className="p-3 rounded-lg bg-[#f8f8f6] border border-[#e6e6e2]">
            <span className="font-mono text-[10px] text-[#64748b] uppercase block">
              RATA-RATA / {report?.granularity === "monthly" ? "BULAN" : "HARI"}
            </span>
            <strong className="font-mono text-sm text-[#0f172a]">
              Rp {activeAvg.toLocaleString("id-ID")}
            </strong>
          </div>
          <div className="p-3 rounded-lg bg-[#f8f8f6] border border-[#e6e6e2]">
            <span className="font-mono text-[10px] text-[#64748b] uppercase block">PUNCAK PENDAPATAN</span>
            <strong className="font-mono text-sm text-[#0f172a]">
              {peakPoint ? `Rp ${peakPoint.revenue.toLocaleString("id-ID")}` : "Rp 0"}
            </strong>
            {peakPoint && peakPoint.revenue > 0 && (
              <span className="text-[10px] text-[#64748b] block font-mono">{peakPoint.label}</span>
            )}
          </div>
          <div className="p-3 rounded-lg bg-[#f8f8f6] border border-[#e6e6e2]">
            <span className="font-mono text-[10px] text-[#64748b] uppercase block">DISKON & ONGKIR</span>
            <strong className="font-mono text-sm text-[#0f172a]">
              -Rp {(report?.revenue?.discount ?? 0).toLocaleString("id-ID")}
            </strong>
            <span className="text-[10px] text-[#64748b] block font-mono">
              Ongkir: Rp {(report?.revenue?.delivery_fee ?? 0).toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        {/* Interactive Chart Area */}
        <div className="relative pt-2">
          {/* Tooltip Bar */}
          <div className="min-h-[28px] mb-2 flex items-center justify-between text-xs px-1">
            {hoveredPoint ? (
              <div className="inline-flex flex-wrap items-center gap-3 px-3 py-1 rounded-lg bg-[#0f172a] text-white font-mono text-[11px] shadow-xs">
                <span className="font-bold">{hoveredPoint.label} ({hoveredPoint.date})</span>
                <span>Total: Rp {hoveredPoint.revenue.toLocaleString("id-ID")}</span>
                <span className="text-emerald-300">Lunas: Rp {hoveredPoint.paid_revenue.toLocaleString("id-ID")}</span>
                <span className="text-slate-300">{hoveredPoint.orders} order</span>
              </div>
            ) : (
              <span className="text-[11px] text-[#64748b] font-mono">
                Arahkan kursor / ketuk grafik untuk melihat rincian pendapatan per {report?.granularity === "monthly" ? "bulan" : "tanggal"}.
              </span>
            )}

            <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-[#64748b]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0f172a] inline-block" />
                Total Order
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                Sudah Lunas
              </span>
            </div>
          </div>

          {series.length === 0 ? (
            <div className="h-52 rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8f8f6] flex flex-col items-center justify-center text-xs text-[#64748b] gap-1">
              <Download className="w-5 h-5 text-[#94a3b8] opacity-60" />
              <span>Belum ada data grafik untuk rentang tanggal ini.</span>
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[520px]">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-56 select-none"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {/* Y-Axis Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const gy = padT + plotH * (1 - ratio);
                    const val = Math.round(maxRevenue * ratio);
                    return (
                      <g key={idx}>
                        <line
                          x1={padL}
                          y1={gy}
                          x2={svgW - padR}
                          y2={gy}
                          stroke={ratio === 0 ? "#cbd5e1" : "#e2e8f0"}
                          strokeWidth={ratio === 0 ? 1.2 : 0.8}
                          strokeDasharray={ratio === 0 ? undefined : "3 3"}
                        />
                        <text
                          x={padL - 8}
                          y={gy + 3}
                          textAnchor="end"
                          className="fill-[#64748b] text-[10px] font-mono"
                        >
                          {formatYAxis(val)}
                        </text>
                      </g>
                    );
                  })}

                  {chartType === "bar" ? (
                    series.map((pt, idx) => {
                      const slotW = plotW / series.length;
                      const barW = Math.max(6, Math.min(34, slotW * 0.62));
                      const bx = padL + idx * slotW + (slotW - barW) / 2;
                      const barH = pt.revenue > 0 ? Math.max(4, (pt.revenue / maxRevenue) * plotH) : 0;
                      const paidH = pt.paid_revenue > 0 ? Math.max(3, (pt.paid_revenue / maxRevenue) * plotH) : 0;
                      const by = padT + plotH - barH;
                      const isHovered = hoveredIdx === idx;
                      const showLabel =
                        series.length <= 12 || idx % Math.ceil(series.length / 8) === 0 || idx === series.length - 1;

                      return (
                        <g
                          key={pt.date}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onClick={() => setHoveredIdx(idx)}
                        >
                          {/* Full height hover target */}
                          <rect
                            x={padL + idx * slotW}
                            y={padT}
                            width={slotW}
                            height={plotH}
                            fill={isHovered ? "rgba(15, 23, 42, 0.04)" : "transparent"}
                          />
                          {/* Total revenue bar */}
                          {barH > 0 && (
                            <rect
                              x={bx}
                              y={by}
                              width={barW}
                              height={barH}
                              rx={3}
                              fill={isHovered ? "#1e293b" : "#0f172a"}
                            />
                          )}
                          {/* Paid overlay bar */}
                          {paidH > 0 && (
                            <rect
                              x={bx}
                              y={padT + plotH - Math.min(barH, paidH)}
                              width={barW}
                              height={Math.min(barH, paidH)}
                              rx={3}
                              fill={isHovered ? "#10b981" : "#059669"}
                            />
                          )}
                          {showLabel && (
                            <text
                              x={bx + barW / 2}
                              y={padT + plotH + 16}
                              textAnchor="middle"
                              className={`text-[9.5px] font-mono ${
                                isHovered ? "fill-[#0f172a] font-bold" : "fill-[#64748b]"
                              }`}
                            >
                              {pt.label}
                            </text>
                          )}
                        </g>
                      );
                    })
                  ) : (
                    <>
                      {/* Gradient Area under line */}
                      <defs>
                        <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>
                      <path d={areaPath} fill="url(#revAreaGrad)" />
                      <path d={linePath} fill="none" stroke="#0f172a" strokeWidth={2.5} strokeLinejoin="round" />

                      {/* Paid revenue dashed line */}
                      <path
                        d={linePoints
                          .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yPaid.toFixed(1)}`)
                          .join(" ")}
                        fill="none"
                        stroke="#059669"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />

                      {linePoints.map(({ x, y, pt, idx }) => {
                        const isHovered = hoveredIdx === idx;
                        const showLabel =
                          series.length <= 12 || idx % Math.ceil(series.length / 8) === 0 || idx === series.length - 1;
                        return (
                          <g
                            key={pt.date}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onClick={() => setHoveredIdx(idx)}
                          >
                            <circle cx={x} cy={y} r={14} fill="transparent" />
                            {isHovered && (
                              <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="2 2" />
                            )}
                            <circle
                              cx={x}
                              cy={y}
                              r={isHovered ? 5 : 3.2}
                              fill={isHovered ? "#059669" : "#0f172a"}
                              stroke="#ffffff"
                              strokeWidth={1.5}
                            />
                            {showLabel && (
                              <text
                                x={x}
                                y={padT + plotH + 16}
                                textAnchor="middle"
                                className={`text-[9.5px] font-mono ${
                                  isHovered ? "fill-[#0f172a] font-bold" : "fill-[#64748b]"
                                }`}
                              >
                                {pt.label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </>
                  )}
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
