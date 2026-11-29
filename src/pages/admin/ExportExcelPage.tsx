import React, { useState, useEffect, useMemo } from 'react';
import {
  Siswa,
  Mutasi,
  StudentClassHistoryRecord,
  ExportLogRecord,
  ALL_59_STUDENT_FIELDS
} from '../../types';
import {
  getSiswaList,
  getMutasiList,
  getAllClassHistoryList,
  recordExportLog,
  getExportLogsList
} from '../../services/dataService';
import {
  exportStudentsToExcel,
  exportMutationsToExcel,
  exportClassHistoryToExcel
} from '../../services/excelService';
import { CLASS_ROSTER } from '../../config/school';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { PageTitle } from '../../components/common/PageTitle';
import { DataTable, Column } from '../../components/common/ModernTable';
import {
  DownloadCloud,
  FileSpreadsheet,
  Filter,
  History,
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  RefreshCw,
  Columns,
  Layers,
  Search,
  UserCheck,
  UserPlus,
  X,
  Trash2,
  ChevronDown
} from 'lucide-react';

type ExportOptionId =
  | 'all_cohorts'
  | 'active_only'
  | 'by_cohort'
  | 'by_academic_year'
  | 'by_class'
  | 'graduated_alumni'
  | 'mutasi_masuk'
  | 'mutasi_keluar'
  | 'full_59_biodata'
  | 'class_history'
  | 'by_status'
  | 'custom_export'
  | 'selected_students_custom';

interface SelectableColumnMeta {
  key: string;
  label: string;
  excelHeader: string;
  sensitive?: boolean;
}

const ALL_SELECTABLE_COLUMNS: SelectableColumnMeta[] = [
  { key: 'NO', label: 'Nomor Urut Baris', excelHeader: 'NO' },
  { key: 'ANGKATAN', label: 'Tahun Angkatan', excelHeader: 'ANGKATAN' },
  { key: 'TAHUN_LULUS', label: 'Tahun Kelulusan', excelHeader: 'TAHUN LULUS' },
  ...ALL_59_STUDENT_FIELDS.map(f => ({
    key: String(f.key),
    label: f.label,
    excelHeader: f.excelHeader,
    sensitive: f.sensitive
  }))
];

const DEFAULT_CUSTOM_COLUMNS: string[] = [
  'NO',
  'rombel',
  'kamar',
  'nis',
  'nisn',
  'nama_lengkap',
  'jenis_kelamin',
  'tempat_lahir',
  'tanggal_lahir',
  'nama_ayah',
  'penghasilan_ayah',
  'nama_ibu',
  'penghasilan_ibu'
];

const EXPORT_OPTIONS: { id: ExportOptionId; number: number; title: string; desc: string }[] = [
  {
    id: 'all_cohorts',
    number: 1,
    title: 'Semua Siswa dari Seluruh Angkatan',
    desc: 'Mengekspor seluruh siswa historis lintas angkatan tanpa batasan tiga tahun.'
  },
  {
    id: 'active_only',
    number: 2,
    title: 'Siswa Aktif Saat Ini',
    desc: 'Mengekspor seluruh siswa yang saat ini berstatus aktif belajar.'
  },
  {
    id: 'by_cohort',
    number: 3,
    title: 'Siswa Berdasarkan Angkatan',
    desc: 'Mengekspor siswa sesuai Tahun Angkatan masuk sekolah.'
  },
  {
    id: 'by_academic_year',
    number: 4,
    title: 'Siswa Berdasarkan Tahun Pelajaran',
    desc: 'Mengekspor daftar siswa yang tercatat pada Tahun Pelajaran tertentu.'
  },
  {
    id: 'by_class',
    number: 5,
    title: 'Siswa Berdasarkan Kelas (Bisa > 1 Kelas)',
    desc: 'Mengekspor daftar siswa untuk 1 atau beberapa kelas sekaligus (7A s/d 9O).'
  },
  {
    id: 'graduated_alumni',
    number: 6,
    title: 'Siswa yang Sudah Lulus (Arsip Alumni)',
    desc: 'Mengekspor seluruh data alumni beserta tahun kelulusan.'
  },
  {
    id: 'mutasi_masuk',
    number: 7,
    title: 'Siswa Mutasi Masuk',
    desc: 'Mengekspor transaksi dan data siswa pindahan masuk.'
  },
  {
    id: 'mutasi_keluar',
    number: 8,
    title: 'Siswa Mutasi Keluar',
    desc: 'Mengekspor transaksi dan data siswa yang pindah / keluar sekolah.'
  },
  {
    id: 'full_59_biodata',
    number: 9,
    title: 'Biodata Lengkap Siswa Beserta Orang Tua (59 Kolom)',
    desc: 'Mengekspor seluruh 59 kolom Buku Induk termasuk data Ayah, Ibu, dan Wali.'
  },
  {
    id: 'class_history',
    number: 10,
    title: 'Riwayat Kelas Siswa Lintas Tahun Pelajaran',
    desc: 'Mengekspor catatan penempatan & kenaikan kelas siswa setiap tahun pelajaran.'
  },
  {
    id: 'by_status',
    number: 11,
    title: 'Data Siswa Berdasarkan Status Tertentu',
    desc: 'Mengekspor siswa berdasarkan filter status (Aktif, Lulus, Mutasi, Nonaktif).'
  },
  {
    id: 'custom_export',
    number: 12,
    title: 'Export Kustom (Pilih Kelas & Kolom Tertentu)',
    desc: 'Bebas memilih lebih dari 1 kelas dan memilih lebih dari 1 kolom tertentu sesuai kebutuhan.'
  },
  {
    id: 'selected_students_custom',
    number: 13,
    title: 'Export Beberapa Nama Siswa yang Dicari & Kolom Tertentu',
    desc: 'Cari dan pilih beberapa nama siswa tertentu secara spesifik, lalu ekspor hanya kolom-kolom yang Anda pilih.'
  }
];

export const ExportExcelPage: React.FC = () => {
  const { adminUser, role } = useAuth();
  const { success, error: notifyError } = useNotification();

  const [students, setStudents] = useState<Siswa[]>([]);
  const [mutations, setMutations] = useState<Mutasi[]>([]);
  const [historyList, setHistoryList] = useState<StudentClassHistoryRecord[]>([]);
  const [exportLogs, setExportLogs] = useState<ExportLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedOption, setSelectedOption] = useState<ExportOptionId>('all_cohorts');
  const [tahunPelajaranFilter, setTahunPelajaranFilter] = useState('all');
  const [angkatanFilter, setAngkatanFilter] = useState('all');
  const [kelasFilter, setKelasFilter] = useState('all');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [tahunLulusFilter, setTahunLulusFilter] = useState('all');
  const [excludeSensitive, setExcludeSensitive] = useState(false);

  // Pencarian & pemilihan beberapa nama siswa spesifik (Fitur 13)
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Kustom kolom export (bisa pilih > 1 kolom)
  const [useCustomColumns, setUseCustomColumns] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState<string[]>(DEFAULT_CUSTOM_COLUMNS);
  const [columnSearch, setColumnSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [st, muts, hist, logs] = await Promise.all([
        getSiswaList(),
        getMutasiList(),
        getAllClassHistoryList(),
        getExportLogsList()
      ]);
      setStudents(st);
      setMutations(muts.filter(m => m.status !== 'dibatalkan'));
      setHistoryList(hist);
      setExportLogs(logs);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data untuk ekspor Excel.';
      setLoadError(msg);
      notifyError('Gagal Memuat Data', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentOptionMeta = useMemo(
    () => EXPORT_OPTIONS.find(o => o.id === selectedOption) || EXPORT_OPTIONS[0],
    [selectedOption]
  );

  const allAvailableClasses = useMemo(() => {
    const set = new Set<string>(CLASS_ROSTER);
    students.forEach(s => {
      if (s.rombel && s.rombel.trim() && s.rombel !== '-') {
        set.add(s.rombel.trim());
      }
    });
    return Array.from(set);
  }, [students]);

  const angkatanOptions = useMemo(() => {
    const s = new Set<string>();
    students.forEach(st => {
      const a = st.angkatan || (st.tanggal_masuk || '').slice(0, 4) || st.tahun_masuk;
      if (a) s.add(a);
    });
    return Array.from(s).sort().reverse();
  }, [students]);

  const tahunLulusOptions = useMemo(() => {
    const s = new Set<string>();
    students
      .filter(st => st.status === 'lulus')
      .forEach(st => {
        if (st.tahun_lulus) s.add(st.tahun_lulus);
      });
    return Array.from(s).sort().reverse();
  }, [students]);

  const filteredSelectableColumns = useMemo(() => {
    const q = columnSearch.trim().toLowerCase();
    if (!q) return ALL_SELECTABLE_COLUMNS;
    return ALL_SELECTABLE_COLUMNS.filter(
      c =>
        c.excelHeader.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.key.toLowerCase().includes(q)
    );
  }, [columnSearch]);

  // Hasil pencarian nama siswa (mendukung pencarian 1 nama atau beberapa nama dipisahkan koma/baris)
  const searchedStudents = useMemo(() => {
    const raw = studentSearchQuery.trim();
    const terms = raw
      .split(/[,;\n]+/)
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);

    const pool = students.filter(s => {
      if (selectedClasses.length > 0 && !selectedClasses.includes(s.rombel)) return false;
      if (selectedClasses.length === 0 && kelasFilter !== 'all' && s.rombel !== kelasFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (angkatanFilter !== 'all') {
        const angk = s.angkatan || (s.tanggal_masuk || '').slice(0, 4) || s.tahun_masuk;
        if (angk !== angkatanFilter) return false;
      }
      return true;
    });

    if (terms.length === 0) {
      return pool.slice(0, 30);
    }

    return pool
      .filter(s => {
        const name = (s.nama_lengkap || '').toLowerCase();
        const nis = (s.nis || '').toLowerCase();
        const nisn = (s.nisn || '').toLowerCase();
        const rombel = (s.rombel || '').toLowerCase();
        return terms.some(
          term =>
            name.includes(term) ||
            nis.includes(term) ||
            nisn.includes(term) ||
            rombel === term
        );
      })
      .slice(0, 60);
  }, [students, studentSearchQuery, selectedClasses, kelasFilter, statusFilter, angkatanFilter]);

  const selectedStudentsList = useMemo(() => {
    const byId = new Map(students.map(s => [s.id, s]));
    return selectedStudentIds.map(id => byId.get(id)).filter((s): s is Siswa => Boolean(s));
  }, [students, selectedStudentIds]);

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  const selectAllSearchedStudents = () => {
    setSelectedStudentIds(prev => {
      const set = new Set(prev);
      searchedStudents.forEach(s => set.add(s.id));
      return Array.from(set);
    });
  };

  const clearSelectedStudents = () => {
    setSelectedStudentIds([]);
  };

  const toggleClassSelection = (cls: string) => {
    setSelectedClasses(prev => {
      const next = prev.includes(cls) ? prev.filter(c => c !== cls) : [...prev, cls];
      if (next.length === 1) {
        setKelasFilter(next[0]);
      } else {
        setKelasFilter('all');
      }
      return next;
    });
  };

  const selectClassGroup = (prefix?: '7' | '8' | '9' | 'all' | 'clear') => {
    if (!prefix || prefix === 'clear') {
      setSelectedClasses([]);
      setKelasFilter('all');
      return;
    }
    if (prefix === 'all') {
      setSelectedClasses([...allAvailableClasses]);
      setKelasFilter('all');
      return;
    }
    const matching = allAvailableClasses.filter(c => c.startsWith(prefix));
    setSelectedClasses(matching);
    setKelasFilter(matching.length === 1 ? matching[0] : 'all');
  };

  const toggleColumnSelection = (colKey: string) => {
    setSelectedColumns(prev =>
      prev.includes(colKey) ? prev.filter(k => k !== colKey) : [...prev, colKey]
    );
  };

  const applyColumnPreset = (
    preset: 'all' | 'identitas' | 'orang_tua' | 'alamat' | 'sekolah_asal' | 'clear'
  ) => {
    if (preset === 'clear') {
      setSelectedColumns([]);
      return;
    }
    if (preset === 'all') {
      setSelectedColumns(ALL_SELECTABLE_COLUMNS.map(c => c.key));
      return;
    }
    if (preset === 'identitas') {
      setSelectedColumns([
        'NO',
        'ANGKATAN',
        'rombel',
        'kamar',
        'nis',
        'nisn',
        'nik_siswa',
        'no_kk',
        'nama_lengkap',
        'jenis_kelamin',
        'tempat_lahir',
        'tanggal_lahir',
        'status_anak',
        'anak_ke',
        'jml_saudara_kandung'
      ]);
      return;
    }
    if (preset === 'orang_tua') {
      setSelectedColumns([
        'NO',
        'rombel',
        'nis',
        'nisn',
        'nama_lengkap',
        'nama_ayah',
        'pekerjaan_ayah',
        'penghasilan_ayah',
        'no_wa_ayah',
        'nama_ibu',
        'pekerjaan_ibu',
        'penghasilan_ibu',
        'no_wa_ibu',
        'nama_wali',
        'pekerjaan_wali',
        'penghasilan_wali',
        'no_hp_orangtua'
      ]);
      return;
    }
    if (preset === 'alamat') {
      setSelectedColumns([
        'NO',
        'rombel',
        'nis',
        'nisn',
        'nama_lengkap',
        'jalan_dusun',
        'rt_rw',
        'kelurahan',
        'kecamatan',
        'kab_kota',
        'provinsi',
        'kode_pos',
        'alamat'
      ]);
      return;
    }
    if (preset === 'sekolah_asal') {
      setSelectedColumns([
        'NO',
        'rombel',
        'nis',
        'nisn',
        'nama_lengkap',
        'jenjang_asal',
        'nama_asal_sekolah',
        'npsn_asal_sekolah',
        'kecamatan_asal_sekolah',
        'kabupaten_asal_sekolah',
        'provinsi_asal_sekolah',
        'no_ijazah_sd',
        'tgl_ijazah_sd'
      ]);
    }
  };

  // Hitung data yang akan diekspor sesuai opsi & filter
  const targetStudents = useMemo(() => {
    if (selectedOption === 'selected_students_custom') {
      return selectedStudentsList;
    }

    return students.filter(s => {
      const angk = s.angkatan || (s.tanggal_masuk || '').slice(0, 4) || s.tahun_masuk;

      if (selectedOption === 'active_only' && s.status !== 'aktif' && s.status !== 'mutasi_masuk') {
        return false;
      }
      if (selectedOption === 'graduated_alumni' && s.status !== 'lulus') {
        return false;
      }

      if (angkatanFilter !== 'all' && angk !== angkatanFilter) return false;

      if (selectedClasses.length > 0) {
        if (!selectedClasses.includes(s.rombel)) return false;
      } else if (kelasFilter !== 'all' && s.rombel !== kelasFilter) {
        return false;
      }

      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (tahunLulusFilter !== 'all' && (s.tahun_lulus || '') !== tahunLulusFilter) return false;
      if (tahunPelajaranFilter !== 'all') {
        const startYr = tahunPelajaranFilter.split('/')[0];
        const hasHistInTa = historyList.some(
          h => h.student_id === s.id && h.tahun_ajaran === tahunPelajaranFilter
        );
        if (!hasHistInTa && angk !== startYr) return false;
      }

      return true;
    });
  }, [
    students,
    historyList,
    selectedOption,
    selectedStudentsList,
    angkatanFilter,
    kelasFilter,
    selectedClasses,
    statusFilter,
    tahunLulusFilter,
    tahunPelajaranFilter
  ]);

  const isCustomColumnActive =
    (selectedOption === 'custom_export' ||
      selectedOption === 'selected_students_custom' ||
      useCustomColumns) &&
    selectedOption !== 'mutasi_masuk' &&
    selectedOption !== 'mutasi_keluar' &&
    selectedOption !== 'class_history';

  const handleExecuteExport = async () => {
    const optMeta = EXPORT_OPTIONS.find(o => o.id === selectedOption)!;
    const kelasLabel =
      selectedClasses.length > 0
        ? selectedClasses.join(', ')
        : kelasFilter;

    const filterSummary: Record<string, string> = {
      tahun_pelajaran: tahunPelajaranFilter,
      angkatan: angkatanFilter,
      kelas: kelasLabel,
      status: statusFilter,
      tahun_kelulusan: tahunLulusFilter,
      kolom_kustom: isCustomColumnActive ? `${selectedColumns.length} kolom dipilih` : 'Semua Kolom'
    };

    if (selectedOption === 'selected_students_custom') {
      if (selectedStudentsList.length === 0) {
        notifyError(
          'Belum Ada Siswa Dipilih',
          'Silakan cari dan pilih minimal 1 nama siswa terlebih dahulu sebelum mengekspor Excel.'
        );
        return;
      }
      filterSummary.siswa_terpilih = `${selectedStudentsList.length} siswa (${selectedStudentsList
        .slice(0, 3)
        .map(s => s.nama_lengkap)
        .join(', ')}${selectedStudentsList.length > 3 ? ', dst.' : ''})`;
    }

    if (selectedOption === 'mutasi_masuk' || selectedOption === 'mutasi_keluar') {
      const jenis = selectedOption === 'mutasi_masuk' ? 'masuk' : 'keluar';
      const mutRows = mutations.filter(m => m.jenis === jenis);
      exportMutationsToExcel(mutRows, { format: 'xlsx', jenis });

      await recordExportLog({
        exported_by_name: adminUser?.nama_lengkap || 'Admin Sekolah',
        exported_by_role: role || 'admin',
        export_type: optMeta.title,
        filter_summary: filterSummary,
        total_records: mutRows.length,
        file_name: `Data_${selectedOption}_SIPDS.xlsx`
      });
      success('Export Selesai', `Berkas Excel ${optMeta.title} berhasil diunduh.`);
      await loadData();
      return;
    }

    if (selectedOption === 'class_history') {
      const stMap = new Map(students.map(s => [s.id, s]));
      const rows = historyList
        .filter(h => {
          if (tahunPelajaranFilter !== 'all' && h.tahun_ajaran !== tahunPelajaranFilter) return false;
          if (selectedClasses.length > 0 && !selectedClasses.includes(h.kelas)) return false;
          if (selectedClasses.length === 0 && kelasFilter !== 'all' && h.kelas !== kelasFilter) return false;
          return true;
        })
        .map(h => {
          const st = stMap.get(h.student_id);
          return {
            tahun_ajaran: h.tahun_ajaran || '2025/2026',
            semester: h.semester || 'Ganjil',
            angkatan: st?.angkatan || st?.tahun_masuk || '-',
            nis: st?.nis || '-',
            nisn: st?.nisn || '-',
            nama_siswa: st?.nama_lengkap || '-',
            kelas: h.kelas,
            tingkat: h.tingkat_kelas,
            kamar: h.kamar || st?.kamar || '-',
            status_riwayat: h.status_riwayat,
            tanggal_mulai: h.tanggal_mulai,
            catatan: h.catatan || '-'
          };
        });

      const fileName = exportClassHistoryToExcel(rows);
      await recordExportLog({
        exported_by_name: adminUser?.nama_lengkap || 'Admin Sekolah',
        exported_by_role: role || 'admin',
        export_type: optMeta.title,
        filter_summary: filterSummary,
        total_records: rows.length,
        file_name: fileName
      });
      success('Export Selesai', `Berkas Excel ${optMeta.title} berhasil diunduh.`);
      await loadData();
      return;
    }

    if (isCustomColumnActive && selectedColumns.length === 0) {
      notifyError(
        'Pilih Minimal 1 Kolom',
        'Silakan centang minimal 1 kolom pada panel Pilihan Kolom Tertentu sebelum mengunduh Excel.'
      );
      return;
    }

    const classSuffix =
      selectedOption === 'selected_students_custom'
        ? `_${selectedStudentsList.length}_SISWA_TERPILIH`
        : selectedClasses.length > 0
        ? `_KELAS_${selectedClasses.slice(0, 4).join('-')}${selectedClasses.length > 4 ? '_DLL' : ''}`
        : kelasFilter !== 'all'
        ? `_KELAS_${kelasFilter}`
        : '';
    const prefix = `SIPDS_${selectedOption.toUpperCase()}${classSuffix}`;

    exportStudentsToExcel(targetStudents, {
      format: 'xlsx',
      excludeSensitiveFamilyInfo: selectedOption === 'full_59_biodata' ? false : excludeSensitive,
      fileNamePrefix: prefix,
      selectedColumns: isCustomColumnActive ? selectedColumns : undefined
    });

    await recordExportLog({
      exported_by_name: adminUser?.nama_lengkap || 'Admin Sekolah',
      exported_by_role: role || 'admin',
      export_type: optMeta.title,
      filter_summary: filterSummary,
      total_records: targetStudents.length,
      file_name: `${prefix}.xlsx`
    });
    success(
      'Export Selesai',
      `Berkas Excel ${optMeta.title} (${targetStudents.length} siswa${
        isCustomColumnActive ? `, ${selectedColumns.length} kolom` : ''
      }) berhasil diunduh.`
    );
    await loadData();
  };

  const resetFilters = () => {
    setTahunPelajaranFilter('all');
    setAngkatanFilter('all');
    setKelasFilter('all');
    setSelectedClasses([]);
    setStatusFilter('all');
    setTahunLulusFilter('all');
    setStudentSearchQuery('');
  };

  const logColumns: Column<ExportLogRecord>[] = [
    {
      header: 'Waktu Ekspor',
      render: l => (
        <span className="font-mono text-xs text-slate-600">
          {new Date(l.created_at).toLocaleString('id-ID')}
        </span>
      ),
      className: 'w-44 whitespace-nowrap'
    },
    {
      header: 'Petugas Ekspor',
      render: l => (
        <div>
          <span className="font-bold text-[#101D35]">{l.exported_by_name}</span>
          <div className="text-[11px] text-slate-500">Peran: {l.exported_by_role}</div>
        </div>
      ),
      className: 'w-48'
    },
    {
      header: 'Jenis Kategori Export',
      render: l => <span className="font-bold text-[#315FEA] text-xs">{l.export_type}</span>
    },
    {
      header: 'Jumlah Baris',
      render: l => (
        <span className="font-mono font-bold text-[#101D35] text-xs">
          {l.total_records.toLocaleString('id-ID')} baris
        </span>
      ),
      className: 'w-32'
    },
    {
      header: 'Nama Berkas',
      render: l => <span className="font-mono text-xs text-slate-600">{l.file_name}</span>
    }
  ];

  return (
    <div className="space-y-6">
      <PageTitle
        category="Data, Akun & Sistem"
        title="Export Data Siswa, Alumni, Mutasi, & Riwayat Kelas (.XLSX)"
        subtitle="Menghasilkan berkas XLSX standar dengan opsi kustom multi-kelas, pencarian beberapa siswa tertentu, & multi-kolom serta perlindungan format teks nomor identitas."
        icon={DownloadCloud}
        actions={
          <button
            type="button"
            onClick={handleExecuteExport}
            className="px-5 py-2.5 rounded-xl bg-[#315FEA] hover:bg-[#244CD2] text-white text-xs font-semibold flex items-center gap-2 shrink-0 shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Unduh File Excel (.XLSX) Sekarang</span>
          </button>
        }
      />

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold">Gagal Memuat Data Ekspor</h4>
              <p className="text-xs text-rose-700 mt-0.5">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Dropdown Pemilih 13 Fitur Kategori Export */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,29,53,0.05)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6 space-y-1.5">
            <label className="block text-xs font-extrabold text-[#101D35]">
              Pilih Jenis / Fitur Export Data Excel (13 Fitur Tersedia)
            </label>
            <div className="relative">
              <select
                value={selectedOption}
                onChange={e => {
                  const nextId = e.target.value as ExportOptionId;
                  setSelectedOption(nextId);
                  if (nextId === 'custom_export' || nextId === 'selected_students_custom') {
                    setUseCustomColumns(true);
                  }
                }}
                className="w-full appearance-none pl-4 pr-10 py-3 rounded-xl border-2 border-[#315FEA]/30 bg-slate-50/70 hover:bg-white text-xs sm:text-sm font-bold text-[#101D35] focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA] transition-all cursor-pointer"
              >
                {EXPORT_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>
                    {opt.number}. {opt.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#315FEA] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="p-3.5 rounded-xl bg-[#101D35] text-white flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-[#315FEA] text-white text-[10px] font-mono">
                    FITUR #{currentOptionMeta.number}
                  </span>
                  <span>{currentOptionMeta.title}</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  {currentOptionMeta.desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Panel Pencarian & Pemilihan Beberapa Nama Siswa (Khusus Fitur #13) */}
      {selectedOption === 'selected_students_custom' && (
        <div className="bg-white rounded-2xl border-2 border-[#315FEA]/30 p-5 shadow-[0_1px_3px_rgba(16,29,53,0.05)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#315FEA]" />
              <h3 className="text-xs font-extrabold text-[#101D35]">
                Cari & Pilih Beberapa Nama Siswa yang Ingin Diekspor
              </h3>
              <span className="px-2.5 py-0.5 rounded-md bg-[#315FEA]/10 text-[#315FEA] text-[11px] font-mono font-bold">
                {selectedStudentsList.length} Siswa Terpilih
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={selectAllSearchedStudents}
                disabled={searchedStudents.length === 0}
                className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#315FEA] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Pilih Semua Hasil Pencarian ({searchedStudents.length})</span>
              </button>
              {selectedStudentsList.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelectedStudents}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Kosongkan Pilihan Siswa</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Kolom Kiri: Input Pencarian & Hasil */}
            <div className="lg:col-span-7 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearchQuery}
                  onChange={e => setStudentSearchQuery(e.target.value)}
                  placeholder="Ketik nama siswa, NIS, atau NISN (pisahkan dengan koma untuk mencari beberapa nama sekaligus)..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
                />
                {studentSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setStudentSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40">
                <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span>
                    Hasil Pencarian Siswa ({searchedStudents.length} ditampilkan)
                  </span>
                  <span>Klik baris untuk memilih / membatalkan</span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {searchedStudents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      Tidak ditemukan siswa yang cocok dengan kata kunci pencarian.
                    </div>
                  ) : (
                    searchedStudents.map(st => {
                      const isPicked = selectedStudentIds.includes(st.id);
                      return (
                        <div
                          key={st.id}
                          onClick={() => toggleStudentSelection(st.id)}
                          className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                            isPicked
                              ? 'bg-[#315FEA]/10 text-[#101D35] font-bold'
                              : 'bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isPicked}
                              onChange={() => {}}
                              className="rounded border-slate-300 text-[#315FEA] focus:ring-[#315FEA] pointer-events-none"
                            />
                            <div className="truncate">
                              <div className="font-bold text-[#101D35] truncate">
                                {st.nama_lengkap}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                NIS: {st.nis || '-'} • NISN: {st.nisn || '-'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#101D35] font-mono font-bold text-[11px]">
                              {st.rombel}
                            </span>
                            {st.kamar && (
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#315FEA] text-[10px] font-semibold">
                                {st.kamar}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Daftar Siswa yang Sudah Dipilih */}
            <div className="lg:col-span-5">
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40 h-full flex flex-col">
                <div className="px-3.5 py-2 bg-[#101D35] text-white flex items-center justify-between text-[11px] font-bold">
                  <span>Daftar Siswa Terpilih ({selectedStudentsList.length} Siswa)</span>
                  <span>Urutan Ekspor</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 flex-1 bg-white">
                  {selectedStudentsList.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                      <p className="font-bold text-slate-700">Belum ada siswa yang dipilih</p>
                      <p className="text-[11px]">
                        Cari nama siswa di sebelah kiri lalu centang nama-nama siswa yang ingin diekspor.
                      </p>
                    </div>
                  ) : (
                    selectedStudentsList.map((st, idx) => (
                      <div
                        key={st.id}
                        className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-[#315FEA]/10 text-[#315FEA] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="truncate">
                            <div className="font-bold text-[#101D35] truncate">
                              {st.nama_lengkap}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              Kelas {st.rombel} • NISN {st.nisn || '-'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleStudentSelection(st.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          title="Hapus dari daftar pilihan"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(16,29,53,0.05)] space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#101D35]">
            <Filter className="w-4 h-4 text-[#315FEA]" />
            <span>Filter Parameter Export Data</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-slate-500 hover:text-[#101D35] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filter</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Tahun Pelajaran
            </label>
            <select
              value={tahunPelajaranFilter}
              onChange={e => setTahunPelajaranFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
            >
              <option value="all">Semua Tahun Pelajaran</option>
              <option value="2026/2027">2026/2027</option>
              <option value="2025/2026">2025/2026</option>
              <option value="2024/2025">2024/2025</option>
              <option value="2023/2024">2023/2024</option>
              <option value="2022/2023">2022/2023</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Angkatan Siswa
            </label>
            <select
              value={angkatanFilter}
              onChange={e => setAngkatanFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
            >
              <option value="all">Seluruh Angkatan</option>
              {angkatanOptions.map(a => (
                <option key={a} value={a}>
                  Angkatan {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Kelas Cepat (Atau Pilih &gt;1 di Bawah)
            </label>
            <select
              value={selectedClasses.length > 1 ? 'multi' : kelasFilter}
              onChange={e => {
                const val = e.target.value;
                if (val === 'all') {
                  setKelasFilter('all');
                  setSelectedClasses([]);
                } else if (val !== 'multi') {
                  setKelasFilter(val);
                  setSelectedClasses([val]);
                }
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
            >
              <option value="all">Semua Kelas</option>
              {selectedClasses.length > 1 && (
                <option value="multi">
                  {selectedClasses.length} Kelas Dipilih ({selectedClasses.slice(0, 3).join(', ')}
                  {selectedClasses.length > 3 ? '...' : ''})
                </option>
              )}
              {allAvailableClasses.map(c => (
                <option key={c} value={c}>
                  Kelas {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Status Siswa
            </label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
            >
              <option value="all">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="lulus">Lulus (Alumni)</option>
              <option value="mutasi_masuk">Mutasi Masuk</option>
              <option value="mutasi_keluar">Mutasi Keluar</option>
              <option value="non_aktif">Non-Aktif</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Tahun Kelulusan
            </label>
            <select
              value={tahunLulusFilter}
              onChange={e => setTahunLulusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
            >
              <option value="all">Semua Tahun Kelulusan</option>
              {tahunLulusOptions.map(th => (
                <option key={th} value={th}>
                  Lulus {th}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Panel Kustom Kelas Tertentu (Bisa Pilih Lebih dari 1 Kelas) */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#101D35]">
              <Layers className="w-4 h-4 text-[#315FEA]" />
              <span>
                Pilih Kustom Kelas Tertentu (Bisa Pilih Lebih dari 1 Kelas)
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#315FEA]/10 text-[#315FEA] text-[11px] font-mono">
                {selectedClasses.length === 0
                  ? 'Semua Kelas'
                  : `${selectedClasses.length} Kelas Dipilih`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectClassGroup('clear')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                Semua Kelas (Reset)
              </button>
              <button
                type="button"
                onClick={() => selectClassGroup('7')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-[#315FEA] cursor-pointer"
              >
                Semua Kelas 7
              </button>
              <button
                type="button"
                onClick={() => selectClassGroup('8')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-[#315FEA] cursor-pointer"
              >
                Semua Kelas 8
              </button>
              <button
                type="button"
                onClick={() => selectClassGroup('9')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-[#315FEA] cursor-pointer"
              >
                Semua Kelas 9
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allAvailableClasses.map(cls => {
              const checked = selectedClasses.includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClassSelection(cls)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    checked
                      ? 'bg-[#315FEA] text-white border-[#315FEA] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#315FEA]/50'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel Kustom Kolom Tertentu (Bisa Pilih Lebih dari 1 Kolom) */}
        {selectedOption !== 'mutasi_masuk' &&
          selectedOption !== 'mutasi_keluar' &&
          selectedOption !== 'class_history' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#101D35] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCustomColumnActive}
                    onChange={e => setUseCustomColumns(e.target.checked)}
                    disabled={
                      selectedOption === 'custom_export' ||
                      selectedOption === 'selected_students_custom'
                    }
                    className="rounded border-slate-300 text-[#315FEA] focus:ring-[#315FEA]"
                  />
                  <Columns className="w-4 h-4 text-[#315FEA]" />
                  <span>
                    Pilih Kustom Kolom Tertentu (Bisa Pilih Lebih dari 1 Kolom)
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#315FEA]/10 text-[#315FEA] text-[11px] font-mono">
                    {isCustomColumnActive
                      ? `${selectedColumns.length} Kolom Dipilih`
                      : 'Semua Kolom Standar (61 Kolom)'}
                  </span>
                </label>

                {isCustomColumnActive && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('all')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-[#315FEA] cursor-pointer"
                    >
                      Pilih Semua Kolom
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('identitas')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Identitas Utama
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('orang_tua')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Orang Tua & Penghasilan
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('alamat')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Alamat & Daerah
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('sekolah_asal')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Sekolah Asal & Ijazah
                    </button>
                    <button
                      type="button"
                      onClick={() => applyColumnPreset('clear')}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 text-[11px] font-semibold text-rose-600 cursor-pointer"
                    >
                      Hapus Pilihan Kolom
                    </button>
                  </div>
                )}
              </div>

              {isCustomColumnActive && (
                <div className="space-y-3 pt-1">
                  <div className="relative max-w-md">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={columnSearch}
                      onChange={e => setColumnSearch(e.target.value)}
                      placeholder="Cari nama kolom (misal: NISN, Penghasilan, Ayah, Ibu, Kamar)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#315FEA]/20 focus:border-[#315FEA]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
                    {filteredSelectableColumns.map(col => {
                      const isChecked = selectedColumns.includes(col.key);
                      return (
                        <label
                          key={col.key}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-[#315FEA]/10 border-[#315FEA] text-[#101D35] font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleColumnSelection(col.key)}
                            className="rounded border-slate-300 text-[#315FEA] focus:ring-[#315FEA]"
                          />
                          <div className="truncate">
                            <div className="truncate">{col.excelHeader}</div>
                            <div className="text-[10px] text-slate-500 font-normal truncate">
                              {col.label}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={excludeSensitive}
              onChange={e => setExcludeSensitive(e.target.checked)}
              className="rounded border-slate-300 text-[#315FEA] focus:ring-[#315FEA]"
            />
            <span>Sembunyikan kolom sensitif (NIK, No KK, Penghasilan)</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {selectedClasses.length > 0 && (
              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                Kelas: {selectedClasses.join(', ')}
              </span>
            )}
            <span className="font-mono font-bold text-[#315FEA] bg-[#315FEA]/10 px-3 py-1 rounded-lg">
              Siap Diekspor: {targetStudents.length.toLocaleString('id-ID')} Siswa{' '}
              {selectedOption === 'selected_students_custom' ? 'Terpilih' : 'Terfilter'}
              {isCustomColumnActive ? ` • ${selectedColumns.length} Kolom` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Catatan Aktivitas Export (export_logs) dengan DataTable */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <History className="w-4 h-4 text-[#315FEA]" />
          <h3 className="font-bold text-[#101D35] text-sm">
            Riwayat Aktivitas Export (<code>export_logs</code>)
          </h3>
        </div>

        <DataTable
          data={exportLogs}
          columns={logColumns}
          keyExtractor={l => l.id}
          isLoading={loading}
          searchPlaceholder="Cari petugas ekspor, kategori export, atau nama berkas..."
          searchFilter={(l, q) =>
            l.exported_by_name.toLowerCase().includes(q) ||
            l.export_type.toLowerCase().includes(q) ||
            l.file_name.toLowerCase().includes(q)
          }
          emptyTitle="Belum Ada Riwayat Aktivitas Export"
          emptyMessage="Setiap kali berkas Excel diunduh, catatan aktivitas akan muncul di tabel ini."
        />
      </div>
    </div>
  );
};

