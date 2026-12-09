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
  Clock,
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

export default function AdminActivityLogSection({
  token,
  refreshSignal = 0,
}: AdminActivityLogSectionProps) {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [category, setCategory] = useState<string>("all");
  const [role, setRole] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [summaryCounts, setSummaryCounts] = useState<{
    total_all: number;
    by_category: Record<string, number>;
  }>({ total_all: 0, by_category: {} });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const loadLogs = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("category", category);
      params.set("role", role);
      params.set("page", String(page));
      params.set("limit", "15");
      if (appliedSearch) params.set("search", appliedSearch);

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
            json.data.summary || { total_all: 0, by_category: {} }
          );
        }
      }
    } catch (err) {
      console.error("Failed to fetch activity logs:", err);
    } finally {
      setIsLoading(false);
    }
  }, [token, category, role, page, appliedSearch]);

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
    <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#0f172a]" />
            <h3 className="font-semibold text-sm text-[#0f172a]">
              Log Aktivitas Sistem & Operasional (Audit Trail)
            </h3>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#f1f5f9] text-[#0f172a] font-semibold">
              {summaryCounts.total_all} total log
            </span>
          </div>
          <p className="text-xs text-[#64748b]">
            Rekam jejak otomatis aktivitas login, registrasi, pesanan, penimbangan, pembayaran, dan pengantaran kurir.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={isLoading}
          className="btn-press px-3 py-1.5 rounded-lg bg-[#f8f8f6] hover:bg-[#f0f0ec] border border-[#e2e2dc] text-xs font-mono text-[#0f172a] flex items-center gap-1.5 self-start sm:self-auto"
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
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              category === "all"
                ? "bg-[#0f172a] text-white shadow-xs"
                : "bg-[#f8f8f6] text-[#475569] border border-[#e2e2dc] hover:bg-[#f0f0ec]"
            }`}
          >
            Semua ({summaryCounts.total_all})
          </button>
          {(["auth", "order", "payment", "delivery", "review"] as const).map((cat) => {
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  category === cat
                    ? "bg-[#0f172a] text-white shadow-xs"
                    : "bg-[#f8f8f6] text-[#475569] border border-[#e2e2dc] hover:bg-[#f0f0ec]"
                }`}
              >
                <span>{cfg.label}</span>
                <span className="font-mono text-[10px] opacity-75">({cnt})</span>
              </button>
            );
          })}
        </div>

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex-1 flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama aktor, #no-order, aksi, atau deskripsi..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#cbd5e1] bg-[#f8f8f6] text-xs text-[#0f172a] focus:outline-none focus:border-[#0f172a]"
              />
            </div>
            <button
              type="submit"
              className="btn-press px-3.5 py-1.5 rounded-lg bg-[#0f172a] text-white text-xs font-semibold shrink-0"
            >
              Cari
            </button>
            {appliedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] text-xs text-[#64748b] hover:text-[#0f172a]"
              >
                Reset
              </button>
            )}
          </form>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#cbd5e1] bg-[#f8f8f6] text-xs font-mono text-[#0f172a] cursor-pointer"
          >
            <option value="all">Semua Role</option>
            <option value="admin">Admin</option>
            <option value="kasir">Kasir</option>
            <option value="kurir">Kurir</option>
            <option value="customer">Pelanggan</option>
            <option value="guest">Tamu</option>
            <option value="system">Sistem</option>
          </select>
        </div>
      </div>

      {/* Activity Feed / Table */}
      {isLoading && logs.length === 0 ? (
        <div className="p-8 text-center text-xs font-mono text-[#64748b] bg-[#f8f8f6] rounded-xl border border-[#e6e6e2]">
          Memuat catatan log aktivitas...
        </div>
      ) : logs.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#64748b] bg-[#f8f8f6] rounded-xl border border-dashed border-[#cbd5e1] space-y-1">
          <p className="font-semibold text-[#0f172a]">Belum ada log aktivitas yang cocok.</p>
          <p>Aktivitas baru akan tercatat otomatis saat pengguna login, membuat pesanan, atau mengubah status.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#f0f0ec] border border-[#e6e6e2] rounded-xl overflow-hidden">
          {logs.map((log) => {
            const cfg = CATEGORY_CONFIG[log.category] || CATEGORY_CONFIG.system;
            const IconComp = cfg.Icon;
            return (
              <div
                key={log.id}
                className="p-3.5 sm:p-4 bg-white hover:bg-[#fafaf8] transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${cfg.badgeClass}`}
                  >
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <strong className="text-[#0f172a] font-semibold">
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
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0f172a] text-white">
                          #{log.entity_id}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed break-words">
                      {log.description}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pl-11 sm:pl-0 text-[11px] font-mono text-[#64748b]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatTimestampWib(log.created_at)} WIB
                  </span>
                  {log.ip_address && (
                    <span className="text-[10px] text-[#94a3b8]">IP: {log.ip_address}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalItems > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs font-mono text-[#64748b]">
          <span>
            Menampilkan halaman {page} dari {totalPages} ({totalItems} log sesuai filter)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f8f8f6] disabled:opacity-40 text-[#0f172a] flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f8f8f6] disabled:opacity-40 text-[#0f172a] flex items-center gap-1"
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
