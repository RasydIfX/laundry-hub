"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  Shield,
  ShoppingBag,
  CreditCard,
  Truck,
  Star,
  Cpu,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Tag,
  Users,
  FileBarChart2,
  Globe,
  Monitor,
  Calendar,
} from "lucide-react";

export interface ActivityLogItem {
  id: number;
  user_id?: number | null;
  actor_name: string;
  actor_role: string;
  action: string;
  category: string;
  entity_type?: string | null;
  entity_id?: string | null;
  description: string;
  metadata?: string | null;
  ip_address?: string | null;
  created_at: string;
  user?: {
    id: number;
    name: string;
    phone: string;
    email?: string | null;
    role: string;
  } | null;
}

interface AdminActivityLogSectionProps {
  token: string | null;
  refreshSignal?: number;
}

const CATEGORY_CONFIG: Record<
  string,
  { label: string; badgeClass: string; Icon: typeof Activity }
> = {
  auth: {
    label: "Autentikasi",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    Icon: Shield,
  },
  order: {
    label: "Pesanan",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: ShoppingBag,
  },
  payment: {
    label: "Pembayaran",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: CreditCard,
  },
  delivery: {
    label: "Pengiriman",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: Truck,
  },
  review: {
    label: "Ulasan",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    Icon: Star,
  },
  catalog: {
    label: "Layanan & Promo",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
    Icon: Tag,
  },
  user: {
    label: "Akun & Alamat",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
    Icon: Users,
  },
  report: {
    label: "Laporan",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    Icon: FileBarChart2,
  },
  system: {
    label: "Sistem",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: Cpu,
  },
};

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  kasir: "Kasir",
  kurir: "Kurir",
  customer: "Pelanggan",
  guest: "Tamu",
  system: "Sistem",
};

function parseMetadata(raw?: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

function formatMetaKey(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMetaValue(val: unknown): string {
  if (val === null || val === undefined) return "-";
  if (typeof val === "boolean") return val ? "Ya" : "Tidak";
  if (typeof val === "number") return val.toLocaleString("id-ID");
  if (Array.isArray(val)) return val.map((v) => (typeof v === "object" ? JSON.stringify(v) : String(v))).join(" • ");
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export default function AdminActivityLogSection({
  token,
  refreshSignal = 0,
}: AdminActivityLogSectionProps) {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [category, setCategory] = useState<string>("all");
  const [role, setRole] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [summaryCounts, setSummaryCounts] = useState<{
    total_all: number;
    today_count: number;
    by_category: Record<string, number>;
  }>({ total_all: 0, today_count: 0, by_category: {} });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const loadLogs = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("category", category);
      params.set("role", role);
      params.set("page", String(page));
      params.set("limit", "20");
      if (appliedSearch) params.set("search", appliedSearch);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const res = await fetch(`/api/activity-logs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setLogs(json.data.logs || []);
          setTotalPages(json.data.pagination?.total_pages || 1);
          setTotalItems(json.data.pagination?.total || 0);
          setSummaryCounts(
            json.data.summary || { total_all: 0, today_count: 0, by_category: {} }
          );
        }
      }
    } catch (err) {
      console.error("Failed to fetch activity logs:", err);
    } finally {
      setIsLoading(false);
    }
  }, [token, category, role, page, appliedSearch, startDate, endDate]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, refreshSignal]);

  const formatTimestampWib = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#DCE7F2] shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="w-4 h-4 text-[#0B2545]" />
            <h3 className="font-semibold text-sm text-[#0B2545]">
              Log Aktivitas Lengkap (Khusus Admin)
            </h3>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#0B2545] text-white font-semibold">
              {summaryCounts.total_all} total aktivitas
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
              {summaryCounts.today_count} hari ini
            </span>
          </div>
          <p className="text-xs text-[#5B7591]">
            Seluruh aktivitas sistem terekam detail: login/logout, registrasi, pesanan, pelacakan, penimbangan, pembayaran, kurir, ulasan, katalog, akun, & export laporan.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={isLoading}
          className="btn-press px-3 py-1.5 rounded-lg bg-[#F6FAFD] hover:bg-[#EAF2F8] border border-[#DCE7F2] text-xs font-mono text-[#0B2545] flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh Log</span>
        </button>
      </div>

      {/* Filters Row */}
      <div className="space-y-3">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setPage(1);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              category === "all"
                ? "bg-[#0B2545] text-white shadow-xs"
                : "bg-[#F6FAFD] text-[#415A77] border border-[#DCE7F2] hover:bg-[#EAF2F8]"
            }`}
          >
            Semua ({summaryCounts.total_all})
          </button>
          {(
            ["auth", "order", "payment", "delivery", "review", "catalog", "user", "report"] as const
          ).map((cat) => {
            const cfg = CATEGORY_CONFIG[cat];
            const cnt = summaryCounts.by_category[cat] || 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  category === cat
                    ? "bg-[#0B2545] text-white shadow-xs"
                    : "bg-[#F6FAFD] text-[#415A77] border border-[#DCE7F2] hover:bg-[#EAF2F8]"
                }`}
              >
                <span>{cfg.label}</span>
                <span className="font-mono text-[10px] opacity-75">({cnt})</span>
              </button>
            );
          })}
        </div>

        {/* Search, Date Filter & Role Filter */}
        <div className="flex flex-col lg:flex-row gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex-1 flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#839BB2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari aktor, #no-order, IP, endpoint, atau isi aktivitas..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#CBDCEB] bg-[#F6FAFD] text-xs text-[#0B2545] focus:outline-none focus:border-[#0B2545]"
              />
            </div>
            <button
              type="submit"
              className="btn-press px-3.5 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold shrink-0"
            >
              Cari
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-[#5B7591] hidden sm:inline" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                title="Dari Tanggal"
                className="px-2 py-1.5 rounded-lg border border-[#CBDCEB] bg-[#F6FAFD] text-xs font-mono text-[#0B2545]"
              />
              <span className="text-[#839BB2] font-mono text-[11px]">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                title="Sampai Tanggal"
                className="px-2 py-1.5 rounded-lg border border-[#CBDCEB] bg-[#F6FAFD] text-xs font-mono text-[#0B2545]"
              />
            </div>

            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#CBDCEB] bg-[#F6FAFD] text-xs font-mono text-[#0B2545] cursor-pointer"
            >
              <option value="all">Semua Role</option>
              <option value="admin">Admin</option>
              <option value="kasir">Kasir</option>
              <option value="kurir">Kurir</option>
              <option value="customer">Pelanggan</option>
              <option value="guest">Tamu</option>
              <option value="system">Sistem</option>
            </select>

            {(appliedSearch || startDate || endDate || category !== "all" || role !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setStartDate("");
                  setEndDate("");
                  setCategory("all");
                  setRole("all");
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#CBDCEB] bg-white hover:bg-[#F6FAFD] text-xs text-[#5B7591] hover:text-[#0B2545]"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      {isLoading && logs.length === 0 ? (
        <div className="p-8 text-center text-xs font-mono text-[#5B7591] bg-[#F6FAFD] rounded-xl border border-[#DCE7F2]">
          Memuat catatan log aktivitas...
        </div>
      ) : logs.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#5B7591] bg-[#F6FAFD] rounded-xl border border-dashed border-[#CBDCEB] space-y-1">
          <p className="font-semibold text-[#0B2545]">Belum ada log aktivitas yang cocok.</p>
          <p>Semua aktivitas baru (login, order, penimbangan, pembayaran, kurir, ulasan, export) akan otomatis muncul di sini.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#DCE7F2] border border-[#DCE7F2] rounded-xl overflow-hidden">
          {logs.map((log) => {
            const cfg = CATEGORY_CONFIG[log.category] || CATEGORY_CONFIG.system;
            const IconComp = cfg.Icon;
            const meta = parseMetadata(log.metadata);
            const isExpanded = expandedId === log.id;
            const deviceInfo = meta?.perangkat ? String(meta.perangkat) : null;
            const endpointInfo = meta?.endpoint ? String(meta.endpoint) : null;

            const detailEntries = meta
              ? Object.entries(meta).filter(([k]) => !["perangkat", "endpoint", "user_agent"].includes(k))
              : [];

            return (
              <div key={log.id} className="bg-white hover:bg-[#fafaf8] transition-colors">
                <div
                  onClick={() => setExpandedId(isExpanded ? null : log.id)}
                  className="p-3.5 sm:p-4 cursor-pointer flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${cfg.badgeClass}`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-mono text-[10px] text-[#839BB2]">#{log.id}</span>
                        <strong className="text-[#0B2545] font-semibold">
                          {log.actor_name}
                        </strong>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                          {ROLE_LABELS[log.actor_role] || log.actor_role}
                        </span>
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded border font-semibold ${cfg.badgeClass}`}
                        >
                          {log.action}
                        </span>
                        {log.entity_id && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B2545] text-white">
                            {log.entity_type ? `${log.entity_type.toUpperCase()}: ` : ""}
                            {log.entity_id}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#334155] leading-relaxed break-words">
                        {log.description}
                      </p>

                      {/* Quick technical tags */}
                      <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-[#5B7591]">
                        {deviceInfo && (
                          <span className="inline-flex items-center gap-1">
                            <Monitor className="w-3 h-3 text-[#839BB2]" />
                            {deviceInfo}
                          </span>
                        )}
                        {log.ip_address && (
                          <span className="inline-flex items-center gap-1">
                            <Globe className="w-3 h-3 text-[#839BB2]" />
                            IP: {log.ip_address}
                          </span>
                        )}
                        {endpointInfo && (
                          <span className="text-[#839BB2]">{endpointInfo}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pl-11 sm:pl-0 text-[11px] font-mono text-[#5B7591]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimestampWib(log.created_at)} WIB
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#0B2545] font-semibold bg-[#f1f5f9] px-2 py-0.5 rounded">
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3 h-3" />
                          <span>Tutup Detail</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3 h-3" />
                          <span>Detail Teknis</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Expandable Full Detail Inspector */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 sm:pl-14">
                    <div className="p-3.5 rounded-xl bg-[#F6FAFD] border border-[#DCE7F2] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DCE7F2] font-mono text-[11px]">
                        <span className="font-bold text-[#0B2545]">
                          INSPEKTOR DETAIL AKTIVITAS (LOG #{log.id})
                        </span>
                        <span className="text-[#5B7591]">
                          User ID: {log.user_id ?? "Guest/Anon"} • Kategori: {cfg.label}
                        </span>
                      </div>

                      {/* Account Info if available */}
                      {log.user && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono bg-white p-2.5 rounded-lg border border-[#DCE7F2]">
                          <div>
                            <span className="text-[#839BB2] block text-[10px]">AKUN TERDAFTAR</span>
                            <strong className="text-[#0B2545]">{log.user.name}</strong>
                          </div>
                          <div>
                            <span className="text-[#839BB2] block text-[10px]">WHATSAPP / HP</span>
                            <span className="text-[#0B2545]">{log.user.phone}</span>
                          </div>
                          <div>
                            <span className="text-[#839BB2] block text-[10px]">EMAIL</span>
                            <span className="text-[#0B2545]">{log.user.email || "-"}</span>
                          </div>
                        </div>
                      )}

                      {/* Structured Metadata Breakdown */}
                      {detailEntries.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5B7591] block">
                            DATA RINCIAN AKTIVITAS (PAYLOAD / PERUBAHAN)
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {detailEntries.map(([k, v]) => (
                              <div
                                key={k}
                                className="p-2 rounded-lg bg-white border border-[#DCE7F2] text-[11px]"
                              >
                                <span className="font-mono text-[10px] text-[#5B7591] block">
                                  {formatMetaKey(k)}
                                </span>
                                <span className="font-mono font-semibold text-[#0B2545] break-all">
                                  {formatMetaValue(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Technical Context (IP, User-Agent, Endpoint) */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] font-mono text-[#5B7591] pt-1">
                        <div className="p-2 rounded bg-white border border-[#DCE7F2]">
                          <span className="text-[#839BB2] block">ALAMAT IP</span>
                          <span className="text-[#0B2545]">{log.ip_address || "Tidak tersedia (Lokal)"}</span>
                        </div>
                        <div className="p-2 rounded bg-white border border-[#DCE7F2]">
                          <span className="text-[#839BB2] block">API ENDPOINT</span>
                          <span className="text-[#0B2545]">{endpointInfo || "-"}</span>
                        </div>
                        <div className="p-2 rounded bg-white border border-[#DCE7F2]">
                          <span className="text-[#839BB2] block">PERANGKAT / USER-AGENT</span>
                          <span className="text-[#0B2545] break-all">
                            {meta?.user_agent ? String(meta.user_agent) : deviceInfo || "-"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalItems > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs font-mono text-[#5B7591]">
          <span>
            Halaman {page} dari {totalPages} ({totalItems} log sesuai filter)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-[#CBDCEB] bg-white hover:bg-[#F6FAFD] disabled:opacity-40 text-[#0B2545] flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-[#CBDCEB] bg-white hover:bg-[#F6FAFD] disabled:opacity-40 text-[#0B2545] flex items-center gap-1"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
