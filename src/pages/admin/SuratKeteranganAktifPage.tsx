import React, { useState, useEffect, useMemo } from 'react';
import { Siswa } from '../../types';
import { getSiswaList } from '../../services/dataService';
import { useSchoolProfile } from '../../services/schoolService';
import { useNotification } from '../../hooks/useNotification';
import {
  formatDateDMY,
  INDONESIAN_MONTH_NAMES,
  toTitleCase,
  toUpperStudentName
} from '../../utils/formatters';
import {
  generateSuratKeteranganAktifF4Pdf,
  SuratKeteranganAktifStudentRow
} from '../../services/pdfService';
import { PageContainer } from '../../components/common/PageContainer';
import { PageTitle } from '../../components/common/PageTitle';
import {
  Search,
  Printer,
  Download,
  FileDown,
  UserPlus,
  Trash2,
  CheckSquare,
  Square,
  Users,
  Edit3,
  Eye,
  ArrowUp,
  ArrowDown,
  X,
  FileText
} from 'lucide-react';

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function formatDateIndonesianLong(val?: unknown): string {
  const dmy = formatDateDMY(val);
  if (!dmy || dmy === '-') return '-';
  const match = dmy.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return dmy;
  const [, dd, mm, yyyy] = match;
  const monthName = INDONESIAN_MONTH_NAMES[parseInt(mm, 10) - 1];
  if (!monthName) return dmy;
  return `${dd} ${monthName} ${yyyy}`;
}

function formatBirthPlaceDate(tempat?: string, tanggal?: string): string {
  const cleanTempat = tempat && tempat.trim() !== '-' ? toTitleCase(tempat.trim()) : '-';
  const dmy = formatDateDMY(tanggal);
  if (!dmy || dmy === '-') return cleanTempat;
  const match = dmy.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return `${cleanTempat}, ${dmy}`;
  const [, dd, mm, yyyy] = match;
  const dayNum = parseInt(dd, 10);
  const monthName = INDONESIAN_MONTH_NAMES[parseInt(mm, 10) - 1];
  if (!monthName) return `${cleanTempat}, ${dmy}`;
  return `${cleanTempat},  ${dayNum} ${monthName} ${yyyy}`;
}

async function imageUrlToDataUri(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(typeof reader.result === 'string' ? reader.result : url);
      };
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export const SuratKeteranganAktifPage: React.FC = () => {
  const { profile } = useSchoolProfile();
  const { success, error: showError, warning } = useNotification();

  const [students, setStudents] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [logoDataUri, setLogoDataUri] = useState<string>('/assets/school-kop-logo.png');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  // Student Search & Selection States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [onlyActiveFilter, setOnlyActiveFilter] = useState<boolean>(true);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [nameFormatMode, setNameFormatMode] = useState<'title' | 'upper'>('title');

  // Letter Metadata States
  const now = useMemo(() => new Date(), []);
  const defaultRomanMonth = ROMAN_MONTHS[now.getMonth()] || 'XII';
  const defaultYear = now.getFullYear();
  const defaultTodayStr = formatDateIndonesianLong(now.toISOString().slice(0, 10));

  const [nomorSurat, setNomorSurat] = useState<string>(
    `240 /KT/SMP.BTI/${defaultRomanMonth}/${defaultYear}`
  );
  const [namaPenandatangan, setNamaPenandatangan] = useState<string>(
    profile.kepala_sekolah || "Drs. MOH. MAS'UD, S.Pd, M.Pd"
  );
  const [jabatanPenandatangan, setJabatanPenandatangan] = useState<string>(
    'Kepala SMP Bhinneka Tunggal Ika'
  );
  const [alamatSekolah, setAlamatSekolah] = useState<string>(
    'Jl. Pesantren Ngalah No.16 Sengonagung Purwosari Pasuruan'
  );
  const [tahunAjaran, setTahunAjaran] = useState<string>(profile.tahun_ajaran || '2026/2027');
  const [kotaTanggalSurat, setKotaTanggalSurat] = useState<string>(
    `Purwosari, ${defaultTodayStr}`
  );
  const [showEditSettings, setShowEditSettings] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    imageUrlToDataUri('/assets/school-kop-logo.png').then(uri => {
      if (mounted) setLogoDataUri(uri);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    getSiswaList()
      .then(data => {
        setStudents(data);
        // Pre-select 1 active student if none selected yet so preview is immediately populated
        const activeList = data.filter(s => s.status === 'aktif');
        if (activeList.length > 0) {
          setSelectedStudentIds([activeList[0].id]);
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const availableClasses = useMemo(() => {
    const rombels = Array.from(
      new Set(
        students
          .map(s => (s.rombel || '').trim())
          .filter(r => r && r !== '-')
      )
    );
    return rombels.sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [students]);

  // Filtered students in the search box
  const searchedStudents = useMemo(() => {
    let pool = students;
    if (onlyActiveFilter) {
      pool = pool.filter(s => s.status === 'aktif');
    }
    if (classFilter !== 'ALL') {
      pool = pool.filter(s => (s.rombel || '').trim() === classFilter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [...pool].sort((a, b) => {
        const cCmp = (a.rombel || '').localeCompare(b.rombel || '', 'id', { numeric: true });
        if (cCmp !== 0) return cCmp;
        return (a.nama_lengkap || '').localeCompare(b.nama_lengkap || '', 'id');
      });
    }

    const terms = q
      .split(/[,;\n]+/)
      .map(t => t.trim())
      .filter(Boolean);

    return pool
      .filter(s => {
        const name = (s.nama_lengkap || '').toLowerCase();
        const nisn = (s.nisn || '').toLowerCase();
        const nis = (s.nis || '').toLowerCase();
        const rombel = (s.rombel || '').toLowerCase();
        return terms.some(
          term =>
            name.includes(term) ||
            nisn.includes(term) ||
            nis.includes(term) ||
            rombel.includes(term)
        );
      })
      .sort((a, b) => (a.nama_lengkap || '').localeCompare(b.nama_lengkap || '', 'id'));
  }, [students, onlyActiveFilter, classFilter, searchQuery]);

  // Ordered list of selected students for the letter table
  const selectedStudents = useMemo(() => {
    const map = new Map(students.map(s => [s.id, s]));
    return selectedStudentIds
      .map(id => map.get(id))
      .filter((s): s is Siswa => Boolean(s));
  }, [students, selectedStudentIds]);

  const formattedStudentRows: SuratKeteranganAktifStudentRow[] = useMemo(() => {
    return selectedStudents.map(s => ({
      namaLengkap:
        nameFormatMode === 'title'
          ? toTitleCase(s.nama_lengkap || '-')
          : toUpperStudentName(s.nama_lengkap || '-'),
      jenisKelamin: s.jenis_kelamin === 'P' ? 'P' : 'L',
      nisn: s.nisn || '-',
      tempatTanggalLahir: formatBirthPlaceDate(s.tempat_lahir, s.tanggal_lahir),
      kelas: (s.rombel || '-').replace(/^KELAS\s+/i, '').trim()
    }));
  }, [selectedStudents, nameFormatMode]);

  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const moveStudentOrder = (index: number, direction: 'up' | 'down') => {
    setSelectedStudentIds(prev => {
      const next = [...prev];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  const selectAllSearchResults = () => {
    const resultIds = searchedStudents.map(s => s.id);
    setSelectedStudentIds(prev => Array.from(new Set([...prev, ...resultIds])));
  };

  const handleGeneratePdf = async (mode: 'save' | 'print') => {
    if (selectedStudents.length === 0) {
      warning('Pilih Siswa', 'Pilih minimal 1 siswa terlebih dahulu untuk dimasukkan ke tabel surat');
      return;
    }

    setIsGeneratingPdf(true);
    try {
      await generateSuratKeteranganAktifF4Pdf(
        {
          nomorSurat,
          namaPenandatangan,
          jabatanPenandatangan,
          alamatSekolah,
          tahunAjaran,
          kotaTanggalSurat,
          npsnSekolah: profile.npsn || '20570884',
          websiteSekolah: profile.website || 'www.smpbhinnekatunggalika.sch.id',
          emailSekolah: profile.email_resmi || 'smpbhinnekatunggalika@gmail.com',
          logoDataUri,
          students: formattedStudentRows
        },
        mode
      );

      success(
        mode === 'print' ? 'Mencetak Surat' : 'PDF Diunduh',
        mode === 'print'
          ? `Membuka dialog cetak Surat Keterangan Aktif (${selectedStudents.length} siswa)`
          : `File PDF Surat Keterangan Aktif (${selectedStudents.length} siswa) berhasil diunduh`
      );
    } catch (err) {
      showError(
        'Gagal Membuat PDF',
        err instanceof Error ? err.message : 'Gagal membuat dokumen PDF Surat Keterangan Aktif'
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadWord = () => {
    if (selectedStudents.length === 0) {
      warning('Pilih Siswa', 'Pilih minimal 1 siswa terlebih dahulu untuk dimasukkan ke tabel surat');
      return;
    }

    const tableRowsHtml = formattedStudentRows
      .map(
        (row, idx) => `
          <tr>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt;">${idx + 1}</td>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:left; font-family:Tahoma,sans-serif; font-size:10.5pt;">${row.namaLengkap}</td>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt;">${row.jenisKelamin}</td>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt;">${row.nisn}</td>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:left; font-family:Tahoma,sans-serif; font-size:10.5pt;">${row.tempatTanggalLahir}</td>
            <td style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt;">${row.kelas}</td>
          </tr>`
      )
      .join('');

    const htmlDoc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>Surat Keterangan Aktif Siswa</title>
        <style>
          @page Section1 {
            size: 215.9mm 330.2mm;
            margin: 14mm 16mm 14mm 16mm;
          }
          div.Section1 { page: Section1; }
          body {
            font-family: Tahoma, Geneva, sans-serif;
            font-size: 11pt;
            color: #000000;
          }
        </style>
      </head>
      <body>
        <div class="Section1">
          <table style="width:100%; border-collapse:collapse; border:none;">
            <tr>
              <td style="width:105px; vertical-align:middle; text-align:center; border:none;">
                <img src="${logoDataUri}" width="96" height="90" alt="Logo SMP BTI" />
              </td>
              <td style="text-align:center; color:#1F497D; border:none;">
                <div style="font-family:Cambria,serif; font-size:20pt; font-weight:bold; line-height:1.05;">YAYASAN DARUT TAQWA</div>
                <div style="font-family:'Bodoni MT Black','Arial Black',serif; font-size:18pt; font-weight:900; line-height:1.12;">SMP BHINNEKA TUNGGAL IKA</div>
                <div style="font-family:'High Tower Text',Georgia,serif; font-size:14pt; font-weight:bold; font-style:italic; line-height:1.12;">Terakreditasi “A”</div>
                <div style="font-family:'Calisto MT',Georgia,serif; font-size:13pt; font-weight:bold; line-height:1.15;">SENGONAGUNG PURWOSARI PASURUAN</div>
                <div style="font-family:'Britannic Bold',Arial,sans-serif; font-size:10pt; font-weight:bold; line-height:1.2;">NSS : 20.2.05.19.08.135 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; NPSN : ${profile.npsn || '20570884'}</div>
                <div style="font-family:Calibri,Arial,sans-serif; font-size:12pt; font-weight:bold; line-height:1.2;">${profile.website || 'www.smpbhinnekatunggalika.sch.id'} email : <u>${profile.email_resmi || 'smpbhinnekatunggalika@gmail.com'}</u></div>
              </td>
            </tr>
          </table>
          <div style="border-top:1.5pt solid #1F497D; border-bottom:1.5pt solid #1F497D; padding:2pt 0; margin-top:4pt; margin-bottom:16pt; text-align:center; color:#1F497D; font-family:Candara,Calibri,sans-serif; font-size:10pt; font-weight:bold;">
            Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343) 613272 Fax (0343) 614405
          </div>

          <div style="text-align:center; margin-bottom:20pt;">
            <div style="font-weight:bold; text-decoration:underline; font-size:11pt;">SURAT KETERANGAN</div>
            <div style="font-size:11pt;">Nomor : ${nomorSurat}</div>
          </div>

          <p style="margin:0 0 6pt 0;">Yang Bertanda tangan di bawah ini :</p>
          <table style="border-collapse:collapse; border:none; margin-left:14pt; margin-bottom:14pt;">
            <tr>
              <td style="width:110pt; padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">Nama</td>
              <td style="width:12pt; padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">:</td>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt; font-weight:bold;">${namaPenandatangan}</td>
            </tr>
            <tr>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">Jabatan</td>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">:</td>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">${jabatanPenandatangan}</td>
            </tr>
            <tr>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">Alamat Sekolah</td>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">:</td>
              <td style="padding:2pt 0; font-family:Tahoma,sans-serif; font-size:11pt;">${alamatSekolah}</td>
            </tr>
          </table>

          <p style="margin:0 0 10pt 0;">Bahwa nama yang tertera dibawah ini:</p>

          <table style="width:100%; border-collapse:collapse; border:1pt solid #000; margin-bottom:18pt;">
            <thead>
              <tr style="background-color:#D9E1F2;">
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:6%;">NO</th>
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:33%;">NAMA LENGKAP SISWA</th>
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:6%;">JK</th>
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:15%;">NISN</th>
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:31%;">Tempat, Tanggal Lahir</th>
                <th style="border:1pt solid #000; padding:4pt 6pt; text-align:center; font-family:Tahoma,sans-serif; font-size:10.5pt; width:9%;">KELAS</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>

          <p style="margin:0 0 12pt 0; line-height:1.45; text-align:justify;">
            Adalah benar-benar murid SMP Bhinneka Tunggal Ika Tahun ajaran ${tahunAjaran}, dan masih aktif sampai sekarang.
          </p>

          <p style="margin:0 0 24pt 0; line-height:1.45; text-align:justify;">
            Demikian surat Keterangan ini dibuat untuk digunakan sebaik-baiknya, atas perhatian dan kerjasamanya disampaikan terima kasih.
          </p>

          <table style="width:100%; border-collapse:collapse; border:none;">
            <tr>
              <td style="width:55%; border:none;"></td>
              <td style="width:45%; border:none; font-family:Tahoma,sans-serif; font-size:11pt; line-height:1.4;">
                <div>${kotaTanggalSurat}</div>
                <div>Mengetahui,</div>
                <div>${jabatanPenandatangan}</div>
                <br /><br /><br /><br />
                <div style="font-weight:bold; text-decoration:underline;">${namaPenandatangan}</div>
              </td>
            </tr>
          </table>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlDoc], {
      type: 'application/msword;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const nomorPrefix = (nomorSurat.split('/')[0] || '240').trim().replace(/[^a-zA-Z0-9]/g, '');
    link.href = url;
    link.download = `${nomorPrefix}_Surat_Keterangan_Aktif_${selectedStudents.length}_Siswa.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    success(
      'File Word Diunduh',
      'File Microsoft Word (.doc) Surat Keterangan Aktif berhasil diunduh'
    );
  };

  return (
    <PageContainer className="space-y-5">
      {/* Header & Primary Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <PageTitle
          title="Cetak Surat Keterangan Aktif Siswa"
          subtitle="Buat surat keterangan siswa aktif resmi ber-KOP SMP Bhinneka Tunggal Ika untuk 1 atau beberapa siswa sekaligus dalam tabel."
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEditSettings(prev => !prev)}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
              showEditSettings
                ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {showEditSettings ? <Eye className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            {showEditSettings ? 'Tutup Edit Atribut Surat' : 'Edit Nomor & Atribut Surat'}
          </button>

          <button
            type="button"
            disabled={isGeneratingPdf || selectedStudents.length === 0}
            onClick={handleDownloadWord}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-[#155EEF]" />
            Unduh Word (.doc)
          </button>

          <button
            type="button"
            disabled={isGeneratingPdf || selectedStudents.length === 0}
            onClick={() => handleGeneratePdf('save')}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Simpan PDF (F4)
          </button>

          <button
            type="button"
            disabled={isGeneratingPdf || selectedStudents.length === 0}
            onClick={() => handleGeneratePdf('print')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#155EEF] hover:bg-[#1048BD] text-white shadow-xs transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Surat ({selectedStudents.length} Siswa)
          </button>
        </div>
      </div>

      {/* Collapsible Letter Metadata Editor */}
      {showEditSettings && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#155EEF]" />
              <h3 className="text-xs font-extrabold text-[#0B1F3A] uppercase tracking-wider">
                Pengaturan Nomor & Identitas Penandatangan Surat
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Perubahan langsung tampil pada pratinjau dokumen di bawah
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Nomor Surat Keterangan
              </label>
              <input
                type="text"
                value={nomorSurat}
                onChange={e => setNomorSurat(e.target.value)}
                placeholder="240 /KT/SMP.BTI/XII/2026"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tahun Ajaran Aktif
              </label>
              <input
                type="text"
                value={tahunAjaran}
                onChange={e => setTahunAjaran(e.target.value)}
                placeholder="2026/2027"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Kota & Tanggal Surat
              </label>
              <input
                type="text"
                value={kotaTanggalSurat}
                onChange={e => setKotaTanggalSurat(e.target.value)}
                placeholder="Purwosari, 06 Desember 2026"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Nama Kepala Sekolah / Penandatangan
              </label>
              <input
                type="text"
                value={namaPenandatangan}
                onChange={e => setNamaPenandatangan(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Jabatan Penandatangan
              </label>
              <input
                type="text"
                value={jabatanPenandatangan}
                onChange={e => setJabatanPenandatangan(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Alamat Sekolah (di Badan Surat)
              </label>
              <input
                type="text"
                value={alamatSekolah}
                onChange={e => setAlamatSekolah(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Split Grid: Left = Student Search & Selection, Right = Live Document Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 cols): Pencarian & Pemilihan Siswa untuk Tabel Surat */}
        <div className="xl:col-span-5 space-y-4">
          {/* Card 1: Cari & Pilih Siswa */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#155EEF]" />
                <h3 className="text-xs font-extrabold text-[#0B1F3A] uppercase tracking-wider">
                  1. Cari & Pilih Siswa ke Tabel Surat
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {searchedStudents.length} siswa ditemukan
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Ketik nama siswa, NISN, atau beberapa nama dipisah koma..."
                className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Bersihkan pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Kelas & Status */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={classFilter}
                  onChange={e => setClassFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-[#155EEF]"
                >
                  <option value="ALL">Semua Kelas</option>
                  {availableClasses.map(c => (
                    <option key={c} value={c}>
                      Kelas {c}
                    </option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyActiveFilter}
                    onChange={e => setOnlyActiveFilter(e.target.checked)}
                    className="rounded border-slate-300 text-[#155EEF] focus:ring-[#155EEF]"
                  />
                  Hanya Siswa Aktif
                </label>
              </div>

              <button
                type="button"
                onClick={selectAllSearchResults}
                disabled={searchedStudents.length === 0}
                className="text-[11px] font-bold text-[#155EEF] hover:underline disabled:opacity-40 cursor-pointer"
              >
                + Tambah Semua Hasil ({searchedStudents.length})
              </button>
            </div>

            {/* Search Result List */}
            <div className="max-h-68 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50/40">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Memuat daftar siswa...
                </div>
              ) : searchedStudents.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Tidak ada siswa yang cocok dengan kata kunci pencarian.
                </div>
              ) : (
                searchedStudents.slice(0, 100).map(s => {
                  const isSelected = selectedStudentIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleStudentSelection(s.id)}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/90 hover:bg-blue-100/70'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-[#155EEF] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {s.nama_lengkap}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            NISN: <span className="font-mono">{s.nisn || '-'}</span> · TTL:{' '}
                            {formatBirthPlaceDate(s.tempat_lahir, s.tanggal_lahir)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-bold">
                          {s.rombel || '-'}
                        </span>
                        {!isSelected && (
                          <span className="p-1 text-[#155EEF] hover:bg-blue-50 rounded-lg">
                            <UserPlus className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Card 2: Daftar Siswa Terpilih di Dalam Surat */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold text-[#0B1F3A] uppercase tracking-wider">
                  2. Daftar Siswa di Tabel Surat ({selectedStudents.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Urutan di bawah ini menentukan nomor urut baris pada tabel surat
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={nameFormatMode}
                  onChange={e => setNameFormatMode(e.target.value as 'title' | 'upper')}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700"
                  title="Format penulisan nama siswa di tabel surat"
                >
                  <option value="title">Nama: Title Case (Yusuf Ilham...)</option>
                  <option value="upper">Nama: HURUF KAPITAL</option>
                </select>

                {selectedStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds([])}
                    className="px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Kosongkan
                  </button>
                )}
              </div>
            </div>

            {selectedStudents.length === 0 ? (
              <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                Belum ada siswa yang dipilih. Klik nama siswa pada hasil pencarian di atas untuk
                memasukkannya ke dalam tabel surat.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {selectedStudents.map((s, idx) => (
                  <div
                    key={s.id}
                    className="px-3 py-2 bg-white flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-[#0B1F3A] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">
                          {nameFormatMode === 'title'
                            ? toTitleCase(s.nama_lengkap)
                            : toUpperStudentName(s.nama_lengkap)}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {s.jenis_kelamin} · {s.nisn} · {s.rombel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStudentOrder(idx, 'up')}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        title="Geser ke atas"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedStudents.length - 1}
                        onClick={() => moveStudentOrder(idx, 'down')}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        title="Geser ke bawah"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStudentSelection(s.id)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                        title="Hapus dari tabel surat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Live WYSIWYG Preview Surat Keterangan Aktif */}
        <div className="xl:col-span-7">
          <div className="bg-slate-200/70 rounded-2xl border border-slate-300/80 p-3 sm:p-6 overflow-x-auto">
            <div className="mx-auto bg-white shadow-lg border border-slate-300 px-7 sm:px-11 py-8 max-w-[760px] text-black">
              {/* KOP SURAT */}
              <div className="flex items-center gap-3">
                <div className="w-24 shrink-0 flex items-center justify-center">
                  <img
                    src={logoDataUri}
                    alt="Logo SMP Bhinneka Tunggal Ika"
                    className="w-23 h-22 object-contain"
                  />
                </div>
                <div className="flex-1 text-center text-[#1F497D] leading-tight">
                  <div
                    className="font-bold tracking-wide text-[21px]"
                    style={{ fontFamily: 'Cambria, "Times New Roman", serif' }}
                  >
                    YAYASAN DARUT TAQWA
                  </div>
                  <div
                    className="font-black text-[19px]"
                    style={{
                      fontFamily:
                        '"Bodoni MT Black", "Bodoni MT", "Arial Black", Georgia, serif'
                    }}
                  >
                    SMP BHINNEKA TUNGGAL IKA
                  </div>
                  <div
                    className="font-bold italic text-[14px]"
                    style={{
                      fontFamily: '"High Tower Text", Georgia, "Times New Roman", serif'
                    }}
                  >
                    Terakreditasi “A”
                  </div>
                  <div
                    className="font-bold text-[13.5px]"
                    style={{ fontFamily: '"Calisto MT", Georgia, "Times New Roman", serif' }}
                  >
                    SENGONAGUNG PURWOSARI PASURUAN
                  </div>
                  <div
                    className="font-bold text-[10.5px]"
                    style={{ fontFamily: '"Britannic Bold", Arial, sans-serif' }}
                  >
                    NSS : 20.2.05.19.08.135 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; NPSN :{' '}
                    {profile.npsn || '20570884'}
                  </div>
                  <div
                    className="font-bold text-[12px]"
                    style={{ fontFamily: 'Calibri, Arial, sans-serif' }}
                  >
                    {profile.website || 'www.smpbhinnekatunggalika.sch.id'} email :{' '}
                    <span className="underline">
                      {profile.email_resmi || 'smpbhinnekatunggalika@gmail.com'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Address Bar between two blue lines */}
              <div
                className="mt-2 mb-6 py-1 border-y-2 border-[#1F497D] text-center text-[#1F497D] font-bold text-[10.5px]"
                style={{ fontFamily: 'Candara, Calibri, Arial, sans-serif' }}
              >
                Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343)
                613272 Fax (0343) 614405
              </div>

              {/* BODY SURAT (Tahoma 11pt) */}
              <div
                className="text-[13px] leading-relaxed text-black"
                style={{ fontFamily: 'Tahoma, Geneva, sans-serif' }}
              >
                {/* Judul Surat */}
                <div className="text-center mb-6">
                  <div className="font-bold underline tracking-wide text-[13.5px]">
                    SURAT KETERANGAN
                  </div>
                  <div>Nomor : {nomorSurat}</div>
                </div>

                {/* Pembuka & Identitas Kepala Sekolah */}
                <p className="mb-1.5">Yang Bertanda tangan di bawah ini :</p>
                <table className="ml-4 mb-5 border-collapse">
                  <tbody>
                    <tr>
                      <td className="pr-6 py-0.5 align-top">Nama</td>
                      <td className="pr-2 py-0.5 align-top">:</td>
                      <td className="py-0.5 font-bold align-top">{namaPenandatangan}</td>
                    </tr>
                    <tr>
                      <td className="pr-6 py-0.5 align-top">Jabatan</td>
                      <td className="pr-2 py-0.5 align-top">:</td>
                      <td className="py-0.5 align-top">{jabatanPenandatangan}</td>
                    </tr>
                    <tr>
                      <td className="pr-6 py-0.5 align-top">Alamat Sekolah</td>
                      <td className="pr-2 py-0.5 align-top">:</td>
                      <td className="py-0.5 align-top">{alamatSekolah}</td>
                    </tr>
                  </tbody>
                </table>

                <p className="mb-3">Bahwa nama yang tertera dibawah ini:</p>

                {/* Tabel Daftar Siswa */}
                <div className="mb-6 overflow-x-auto">
                  <table className="w-full border-collapse border border-black text-[12.5px]">
                    <thead>
                      <tr className="bg-[#D9E1F2] font-bold text-center">
                        <th className="border border-black px-2 py-1.5 w-10">NO</th>
                        <th className="border border-black px-2.5 py-1.5">NAMA LENGKAP SISWA</th>
                        <th className="border border-black px-2 py-1.5 w-10">JK</th>
                        <th className="border border-black px-2.5 py-1.5 w-28">NISN</th>
                        <th className="border border-black px-2.5 py-1.5">
                          Tempat, Tanggal Lahir
                        </th>
                        <th className="border border-black px-2 py-1.5 w-16">KELAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formattedStudentRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="border border-black px-3 py-4 text-center text-slate-400 italic"
                          >
                            Pilih siswa di panel sebelah kiri untuk menampilkan data di tabel
                            surat
                          </td>
                        </tr>
                      ) : (
                        formattedStudentRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="border border-black px-2 py-1 text-center">
                              {idx + 1}
                            </td>
                            <td className="border border-black px-2.5 py-1 text-left">
                              {row.namaLengkap}
                            </td>
                            <td className="border border-black px-2 py-1 text-center">
                              {row.jenisKelamin}
                            </td>
                            <td className="border border-black px-2.5 py-1 text-center">
                              {row.nisn}
                            </td>
                            <td className="border border-black px-2.5 py-1 text-left">
                              {row.tempatTanggalLahir}
                            </td>
                            <td className="border border-black px-2 py-1 text-center">
                              {row.kelas}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Paragraf Penutup */}
                <p className="mb-4 text-justify leading-relaxed">
                  Adalah benar-benar murid SMP Bhinneka Tunggal Ika Tahun ajaran {tahunAjaran},
                  dan masih aktif sampai sekarang.
                </p>

                <p className="mb-8 text-justify leading-relaxed">
                  Demikian surat Keterangan ini dibuat untuk digunakan sebaik-baiknya, atas
                  perhatian dan kerjasamanya disampaikan terima kasih.
                </p>

                {/* Tanda Tangan */}
                <div className="flex justify-end">
                  <div className="w-68 text-left">
                    <div>{kotaTanggalSurat}</div>
                    <div>Mengetahui,</div>
                    <div>{jabatanPenandatangan}</div>
                    <div className="h-18" />
                    <div className="font-bold underline">{namaPenandatangan}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};
