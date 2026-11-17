import React, { useEffect, useState, useMemo } from 'react';
import {
  getAnalyticsDataBundle,
  computeFilteredAnalytics
} from '../../services/dataService';
import {
  Siswa,
  Mutasi,
  PerubahanBiodata,
  AuditLog,
  ImportBatchRecord,
  ExportLogRecord,
  DashboardFilterState
} from '../../types';
import { AnalyticsChartsGrid } from '../../components/admin/AnalyticsChartsGrid';
import { useSchoolProfile } from '../../services/schoolService';
import { PageTitle } from '../../components/common/PageTitle';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import {
  UserCheck,
  UserPlus,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  AlertCircle,
  LayoutDashboard,
  RefreshCw,
  AlertTriangle,
  ClipboardCheck,
  BarChart3
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (menuId: string) => void;
}

const getDefaultFilters = (): DashboardFilterState => ({
  tahunAjaran: 'all',
  selectedYear: 'all',
  semesterPeriod: 'all',
  selectedMonth: 'all',
  angkatan: 'all',
  kelas: 'all',
  jenjang: 'all',
  jenisKelamin: 'all',
  status: 'all',
  dateFrom: '',
  dateTo: ''
});

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { profile: schoolProfile } = useSchoolProfile();
  const [students, setStudents] = useState<Siswa[]>([]);
  const [mutations, setMutations] = useState<Mutasi[]>([]);
  const [proposals, setProposals] = useState<PerubahanBiodata[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [importBatches, setImportBatches] = useState<ImportBatchRecord[]>([]);
  const [exportLogs, setExportLogs] = useState<ExportLogRecord[]>([]);
  const [filters, setFilters] = useState<DashboardFilterState>(getDefaultFilters);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = async (forceRefresh = false) => {
    setLoading(true);
    setLoadError(null);
    try {
      const bundle = await getAnalyticsDataBundle(forceRefresh);
      setStudents(bundle.students);
      setMutations(bundle.mutations);
      setProposals(bundle.proposals);
      setAuditLogs(bundle.auditLogs);
      setImportBatches(bundle.importBatches);
      setExportLogs(bundle.exportLogs);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat data dashboard dari database.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const analytics = useMemo(
    () =>
      computeFilteredAnalytics(students, mutations, proposals, filters, {
        auditLogs,
        importBatches,
        exportLogs
      }),
    [students, mutations, proposals, filters, auditLogs, importBatches, exportLogs]
  );

  const recentAudits = useMemo(() => auditLogs.slice(0, 6), [auditLogs]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="stat" count={8} />
        <LoadingSkeleton variant="table" rows={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle
        category="Ikhtisar & Analitik"
        title={`Dashboard SIPDS — ${schoolProfile.nama_sekolah}`}
        subtitle={`Tahun Ajaran ${schoolProfile.tahun_ajaran} (${schoolProfile.semester_aktif}). Seluruh indikator statistik, ringkasan mutasi, dan grafik bulanan dihitung langsung dari data aktual Supabase.`}
        icon={LayoutDashboard}
        actions={
          <>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#172B4D] bg-white border border-slate-200 hover:bg-[#EAF2FF]/50 rounded-xl flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#155EEF]" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('import-excel')}
              className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#172B4D] bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Import Excel</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('data-siswa')}
              className="min-h-[42px] px-4 py-2 text-xs font-bold bg-[#155EEF] hover:bg-[#0E4BCE] text-white rounded-xl flex items-center gap-1.5 transition-all shadow-xs whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Kelola Data Siswa</span>
            </button>
          </>
        }
      />

      {loadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-950">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <div className="font-bold">Gagal Memuat Sebagian Data</div>
              <div className="text-rose-800">{loadError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadData(true)}
            className="min-h-[40px] px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold whitespace-nowrap cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Executive Summary Banner */}
      <div className="p-5 sm:p-6 bg-[#0B1F3A] text-white rounded-2xl border border-[#1E3E6D] shadow-[0_8px_24px_-6px_rgba(11,31,58,0.2)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#E5AE36]">
            Portal Tata Usaha &amp; Kesiswaan
          </span>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight mt-1 text-white">
            Ringkasan Eksekutif Buku Induk, Mutasi &amp; Statistik Bulanan
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Pantau jumlah siswa aktif per kelas, pergerakan mutasi masuk dan keluar, serta validasi perubahan biodata orang tua secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('konfirmasi-data')}
            className="min-h-[42px] px-3.5 py-2 text-xs font-bold bg-[#132F54] hover:bg-[#1E3E6D] text-white border border-white/15 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#E5AE36]" />
            <span>Konfirmasi Data</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('statistik')}
            className="min-h-[42px] px-4 py-2 text-xs font-bold bg-[#155EEF] hover:bg-[#0E4BCE] text-white rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Laporan Statistik Lengkap</span>
          </button>
        </div>
      </div>

      {/* Pending Verification Alert if any */}
      {analytics.pendingVerifikasi > 0 && (
        <div className="p-4 bg-[#FEF7E6] border border-[#E5AE36]/50 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E5AE36]/20 text-[#0B1F3A] flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#172B4D]">
                Terdapat {analytics.pendingVerifikasi} pengajuan perubahan biodata dari orang tua siswa menunggu persetujuan
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Periksa perbandingan data lama dan baru secara berdampingan sebelum memperbarui Buku Induk Siswa.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('verifikasi-perubahan')}
            className="min-h-[42px] px-4 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white rounded-xl text-xs font-bold whitespace-nowrap transition-colors shadow-2xs cursor-pointer"
          >
            Verifikasi Sekarang
          </button>
        </div>
      )}

      {/* Kartu Statistik + Grafik Batang Bulanan (Jan-Des) & Komparatif */}
      <AnalyticsChartsGrid
        analytics={analytics}
        filters={filters}
        onChangeFilters={setFilters}
        onResetFilters={() => setFilters(getDefaultFilters())}
        onNavigate={onNavigate}
      />

      {/* Quick Actions & Recent Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_0_rgba(11,31,58,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-[#172B4D] text-sm mb-3 pb-2.5 border-b border-slate-100">
              Akses Cepat Fitur Utama
            </h3>

            <div className="space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('data-siswa')}
                className="w-full min-h-[46px] p-3 rounded-xl border border-slate-200/90 hover:border-[#155EEF]/40 hover:bg-[#EAF2FF]/50 flex items-center justify-between text-left transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <UserPlus className="w-4 h-4 text-[#155EEF]" />
                  <span className="font-semibold text-[#172B4D]">Kelola Buku Induk 59 Kolom</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('konfirmasi-data')}
                className="w-full min-h-[46px] p-3 rounded-xl border border-slate-200/90 hover:border-[#155EEF]/40 hover:bg-[#EAF2FF]/50 flex items-center justify-between text-left transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-4 h-4 text-[#155EEF]" />
                  <span className="font-semibold text-[#172B4D]">Periode Konfirmasi Data Siswa</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('mutasi-keluar')}
                className="w-full min-h-[46px] p-3 rounded-xl border border-slate-200/90 hover:border-[#E5AE36]/60 hover:bg-[#FEF7E6]/50 flex items-center justify-between text-left transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <TrendingUp className="w-4 h-4 text-[#D97706]" />
                  <span className="font-semibold text-[#172B4D]">Mutasi &amp; Cetak Surat Mutasi F4</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('akun-orang-tua')}
                className="w-full min-h-[46px] p-3 rounded-xl border border-slate-200/90 hover:border-[#155EEF]/40 hover:bg-[#EAF2FF]/50 flex items-center justify-between text-left transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-[#0B1F3A]" />
                  <span className="font-semibold text-[#172B4D]">Manajemen Pengguna &amp; Akun NISN</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
              </button>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] text-[#64748B]">
            {schoolProfile.nama_sekolah} · Sistem Informasi Pengelolaan Data Siswa
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-[0_1px_3px_0_rgba(11,31,58,0.04)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-[#172B4D] text-sm">
                Aktivitas Terbaru (Audit Log)
              </h3>
              <p className="text-xs text-[#64748B]">
                Pencatatan kronologis aktivitas sistem beserta rekaman perubahan data
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit-log')}
              className="text-xs text-[#155EEF] hover:text-[#0B1F3A] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>Lihat Semua Log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAudits.length === 0 ? (
            <EmptyState
              title="Belum Ada Aktivitas Tercatat"
              description="Aktivitas operasional kesiswaan akan muncul secara kronologis di sini."
            />
          ) : (
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {recentAudits.map(log => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#172B4D]">{log.user_name}</span>
                      <span className="text-[10px] text-[#64748B]">({log.user_role})</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-[#155EEF] font-semibold text-[11px]">
                        {log.action}
                      </span>
                    </div>
                    <p className="text-[#64748B] text-xs mt-1">{log.details}</p>
                  </div>
                  <span className="text-[11px] text-[#64748B] font-mono tabular-nums whitespace-nowrap shrink-0">
                    {new Date(log.created_at).toLocaleDateString('id-ID', {
                      timeZone: 'Asia/Jakarta'
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
