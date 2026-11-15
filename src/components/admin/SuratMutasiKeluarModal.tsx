import React, { useState, useEffect, useMemo } from 'react';
import { Mutasi, Siswa } from '../../types';
import { useSchoolProfile } from '../../services/schoolService';
import {
  formatDateDMY,
  INDONESIAN_MONTH_NAMES,
  toTitleCase,
  toUpperStudentName
} from '../../utils/formatters';
import { X, FileDown, Printer, Edit3, Eye, CheckCircle2, Download } from 'lucide-react';
import { generateSuratMutasiKeluarF4Pdf } from '../../services/pdfService';

interface SuratMutasiKeluarModalProps {
  mutation: Mutasi | null;
  student: Siswa | null;
  sequenceNumber?: number;
  isOpen: boolean;
  onClose: () => void;
}

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function formatDateSurat(val?: unknown): string {
  const dmy = formatDateDMY(val);
  if (!dmy || dmy === '-') return '-';
  const match = dmy.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return dmy;
  const [, dd, mm, yyyy] = match;
  const dayNum = parseInt(dd, 10);
  const monthName = INDONESIAN_MONTH_NAMES[parseInt(mm, 10) - 1];
  if (!monthName) return dmy;
  return `${dayNum} ${monthName} ${yyyy}`;
}

function parseKelasInfo(rawKelas?: string): {
  diterimaDiKelas: string;
  kelasDitinggalkan: string;
} {
  const clean = (rawKelas || '').trim().toUpperCase().replace(/^KELAS\s+/i, '');
  if (!clean) {
    return {
      diterimaDiKelas: 'VII (Tujuh)',
      kelasDitinggalkan: 'Kelas VII (Tujuh)'
    };
  }

  const gradeChar = clean.charAt(0);
  const suffix = clean.slice(1).trim();

  let roman = 'VII';
  let word = 'Tujuh';

  if (gradeChar === '9') {
    roman = 'IX';
    word = 'Sembilan';
  } else if (gradeChar === '8') {
    roman = 'VIII';
    word = 'Delapan';
  } else if (gradeChar === '7') {
    roman = 'VII';
    word = 'Tujuh';
  }

  const diterimaDiKelas = `${roman} (${word})`;
  const kelasDitinggalkan = suffix
    ? `Kelas ${roman} (${word}) ${suffix}`
    : `Kelas ${roman} (${word})`;

  return { diterimaDiKelas, kelasDitinggalkan };
}

function buildDefaultNomorSurat(mutation: Mutasi, seqNum = 1): string {
  if (mutation.no_surat && mutation.no_surat.trim() !== '' && mutation.no_surat.trim() !== '-') {
    return mutation.no_surat.trim();
  }
  const dmy = formatDateDMY(mutation.tanggal_mutasi);
  const match = dmy.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  const monthIdx = match ? parseInt(match[2], 10) - 1 : new Date().getMonth();
  const year = match ? match[3] : String(new Date().getFullYear());
  const romanMonth = ROMAN_MONTHS[monthIdx] || 'VIII';
  const paddedSeq = String(seqNum).padStart(3, '0');
  return `${paddedSeq} /MK/SMP.BTI/ ${romanMonth} /${year}`;
}

function buildStudentAddress(student: Siswa | null): string {
  if (!student) return '-';
  const parts: string[] = [];
  if (student.jalan_dusun && student.jalan_dusun !== '-') {
    parts.push(student.jalan_dusun.trim());
  }
  if (student.rt_rw && student.rt_rw !== '-') {
    parts.push(student.rt_rw.trim());
  }
  if (student.kelurahan && student.kelurahan !== '-') {
    parts.push(student.kelurahan.trim());
  }
  if (student.kecamatan && student.kecamatan !== '-') {
    parts.push(student.kecamatan.trim());
  }
  if (student.kab_kota && student.kab_kota !== '-') {
    parts.push(student.kab_kota.trim().replace(/^(Kab\.|Kabupaten|Kota)\s+/i, ''));
  }
  if (parts.length > 0) {
    return parts.join(' ');
  }
  if (student.alamat && student.alamat !== '-') {
    return student.alamat.trim();
  }
  return '-';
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

export const SuratMutasiKeluarModal: React.FC<SuratMutasiKeluarModalProps> = ({
  mutation,
  student,
  sequenceNumber = 1,
  isOpen,
  onClose
}) => {
  const { profile } = useSchoolProfile();
  const [activeMode, setActiveMode] = useState<'preview' | 'edit'>('preview');
  const [logoDataUri, setLogoDataUri] = useState<string>('/assets/school-kop-logo.png');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  // Editable state fields for the letter
  const [nomorSurat, setNomorSurat] = useState('');
  const [namaSiswa, setNamaSiswa] = useState('');
  const [nisNisn, setNisNisn] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('');
  const [tempatTglLahir, setTempatTglLahir] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('SMP Bhinneka Tunggal Ika');
  const [masukSekolahIni, setMasukSekolahIni] = useState('');
  const [diterimaDiKelas, setDiterimaDiKelas] = useState('');
  const [kelasDitinggalkan, setKelasDitinggalkan] = useState('');
  const [tanggalPindah, setTanggalPindah] = useState('');
  const [alasanPindah, setAlasanPindah] = useState('');
  const [pindahKe, setPindahKe] = useState('');
  const [namaOrangTua, setNamaOrangTua] = useState('');
  const [alamatSiswa, setAlamatSiswa] = useState('');
  const [keterangan, setKeterangan] = useState('-');
  const [penanggungSpp, setPenanggungSpp] = useState('');
  const [uangSppDibayar, setUangSppDibayar] = useState('-');
  const [kotaTanggalSurat, setKotaTanggalSurat] = useState('');
  const [kepalaSekolah, setKepalaSekolah] = useState('');
  const [waOperator, setWaOperator] = useState('0856 5583 8844');
  const [namaOperator, setNamaOperator] = useState('P. Hadi');

  const logoSourceUrl = useMemo(() => {
    return '/assets/school-kop-logo.png';
  }, []);

  useEffect(() => {
    let mounted = true;
    imageUrlToDataUri(logoSourceUrl).then(uri => {
      if (mounted) setLogoDataUri(uri);
    });
    return () => {
      mounted = false;
    };
  }, [logoSourceUrl]);

  useEffect(() => {
    if (!mutation) return;

    const kelasInfo = parseKelasInfo(mutation.kelas || student?.rombel);
    const parentNameRaw =
      (student?.nama_ayah && student.nama_ayah !== '-' ? student.nama_ayah : '') ||
      (student?.nama_wali && student.nama_wali !== '-' ? student.nama_wali : '') ||
      (student?.nama_ibu && student.nama_ibu !== '-' ? student.nama_ibu : '') ||
      '-';
    const parentNameFormatted =
      parentNameRaw !== '-' ? toTitleCase(parentNameRaw) : '-';

    const tglPindahFormatted = formatDateSurat(mutation.tanggal_mutasi);
    const tglLahirFormatted = student?.tanggal_lahir
      ? formatDateSurat(student.tanggal_lahir)
      : '-';
    const tempatLahirFormatted = student?.tempat_lahir
      ? toTitleCase(student.tempat_lahir)
      : '-';

    const tahunMasuk =
      student?.angkatan ||
      student?.tahun_masuk ||
      (mutation.kelas?.startsWith('9')
        ? '2024'
        : mutation.kelas?.startsWith('8')
        ? '2025'
        : '2026');

    setNomorSurat(buildDefaultNomorSurat(mutation, sequenceNumber));
    setNamaSiswa(toUpperStudentName(mutation.nama_siswa || student?.nama_lengkap || ''));
    setNisNisn(`${mutation.nis || student?.nis || '-'}/ ${mutation.nisn || student?.nisn || '-'}`);
    setJenisKelamin(
      student?.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki - laki'
    );
    setTempatTglLahir(
      tempatLahirFormatted !== '-' && tglLahirFormatted !== '-'
        ? `${tempatLahirFormatted}, ${tglLahirFormatted}`
        : tempatLahirFormatted !== '-'
        ? tempatLahirFormatted
        : tglLahirFormatted
    );
    setAsalSekolah('SMP Bhinneka Tunggal Ika');
    setMasukSekolahIni(String(tahunMasuk));
    setDiterimaDiKelas(kelasInfo.diterimaDiKelas);
    setKelasDitinggalkan(kelasInfo.kelasDitinggalkan);
    setTanggalPindah(tglPindahFormatted);
    setAlasanPindah(mutation.alasan || 'Permintaan Orang Tua');
    setPindahKe(mutation.sekolah_tujuan || '-');
    setNamaOrangTua(parentNameFormatted);
    setAlamatSiswa(buildStudentAddress(student));
    setKeterangan(mutation.keterangan || '-');
    setPenanggungSpp(parentNameFormatted);
    setUangSppDibayar('-');
    setKotaTanggalSurat(`Purwosari, ${tglPindahFormatted}`);
    setKepalaSekolah(profile.kepala_sekolah || "Drs. MOH. MAS'UD, S.Pd, M.Pd");
  }, [mutation, student, sequenceNumber, profile.kepala_sekolah]);

  if (!isOpen || !mutation) return null;

  const handlePdfAction = async (mode: 'save' | 'print') => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const embeddedLogo = await imageUrlToDataUri(logoSourceUrl);
      await generateSuratMutasiKeluarF4Pdf(
        {
          nomorSurat,
          namaSiswa,
          nisNisn,
          jenisKelamin,
          tempatTglLahir,
          asalSekolah,
          masukSekolahIni,
          diterimaDiKelas,
          kelasDitinggalkan,
          tanggalPindah,
          alasanPindah,
          pindahKe,
          namaOrangTua,
          alamatSiswa,
          keterangan,
          penanggungSpp,
          uangSppDibayar,
          kotaTanggalSurat,
          kepalaSekolah,
          waOperator,
          namaOperator,
          npsnSekolah: profile.npsn || '20570884',
          websiteSekolah: profile.website || 'www.smpbhinnekatunggalika.sch.id',
          emailSekolah: profile.email_resmi || 'smpbhinnekatunggalika@gmail.com',
          logoDataUri: embeddedLogo
        },
        mode
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadWordDoc = async () => {
    const embeddedLogo = await imageUrlToDataUri(logoSourceUrl);
    const safeName = (namaSiswa || 'SISWA')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_');
    const nomorPrefix = (nomorSurat.split('/')[0] || '001').trim().replace(/[^a-zA-Z0-9]/g, '');
    const fileName = `${nomorPrefix}_Mutasi_Keluar_${safeName}.doc`;

    // Exact Fonts & Font Sizes from PDF:
    // KOP SURAT (Color #1F497D):
    // 1. YAYASAN DARUT TAQWA -> Cambria, Bold, 20pt
    // 2. SMP BHINNEKA TUNGGAL IKA -> Bodoni MT Black, 18pt
    // 3. Terakreditasi “A” -> High Tower Text Bold Italic 14pt + Californian FB Bold Italic 14pt
    // 4. SENGONAGUNG PURWOSARI PASURUAN -> Calisto MT, Bold, 13pt
    // 5. NSS : 20.2.05.19.08.135   NPSN : 20570884 -> Britannic Bold, 10pt
    // 6. www.smpbhinnekatunggalika.sch.id email : smpbhinnekatunggalika@gmail.com -> Calibri, Bold, 12pt
    // 7. Jl. Pesantren Ngalah No. 16 ... -> Candara, Bold, 10pt (di antara garis biru atas & bawah)
    // ISI SURAT:
    // Font Tahoma ukuran 11pt
    // KERTAS:
    // Ukuran F4 (215.9mm x 330.2mm / 8.5in x 13in)
    const wordHtml = `
<html xmlns:v="urn:schemas-microsoft-com:vml"
      xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>Surat Mutasi Keluar - ${namaSiswa}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 215.9mm 330.2mm; /* Kertas F4 / Folio (215 x 330 mm) */
      mso-page-orientation: portrait;
      margin: 10mm 15mm 12mm 15mm;
      mso-header-margin: 8mm;
      mso-footer-margin: 8mm;
    }
    div.Section1 {
      page: Section1;
    }
    body {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      color: #000000;
      line-height: 1.32;
      margin: 0;
      padding: 0;
    }
    .kop-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2pt;
    }
    .kop-yayasan {
      font-family: Cambria, "Times New Roman", serif;
      font-size: 20pt;
      font-weight: bold;
      color: #1F497D;
      text-align: center;
      line-height: 1.05;
    }
    .kop-sekolah {
      font-family: "Bodoni MT Black", "Bodoni MT", "Arial Black", Georgia, serif;
      font-size: 18pt;
      font-weight: 900;
      color: #1F497D;
      text-align: center;
      line-height: 1.1;
    }
    .kop-akreditasi {
      font-family: "High Tower Text", Georgia, "Times New Roman", serif;
      font-size: 14pt;
      font-style: italic;
      font-weight: bold;
      color: #1F497D;
      text-align: center;
      line-height: 1.1;
    }
    .kop-akreditasi-quote {
      font-family: "Californian FB", Georgia, "Times New Roman", serif;
      font-size: 14pt;
      font-style: italic;
      font-weight: bold;
      color: #1F497D;
    }
    .kop-kecamatan {
      font-family: "Calisto MT", Georgia, "Times New Roman", serif;
      font-size: 13pt;
      font-weight: bold;
      color: #1F497D;
      text-align: center;
      line-height: 1.15;
    }
    .kop-nss {
      font-family: "Britannic Bold", "Arial Narrow", Arial, sans-serif;
      font-size: 10pt;
      font-weight: bold;
      color: #1F497D;
      text-align: center;
      line-height: 1.15;
    }
    .kop-web {
      font-family: Calibri, Arial, sans-serif;
      font-size: 12pt;
      font-weight: bold;
      color: #1F497D;
      text-align: center;
      line-height: 1.2;
    }
    .kop-address-bar {
      width: 100%;
      border-top: 1.5pt solid #1F497D;
      border-bottom: 1.5pt solid #1F497D;
      padding: 2pt 0;
      text-align: center;
      font-family: Candara, Calibri, sans-serif;
      font-size: 10pt;
      font-weight: bold;
      color: #1F497D;
      margin-top: 2pt;
      margin-bottom: 12pt;
    }
    .surat-body {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      color: #000000;
    }
    .title-block {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      text-align: center;
      margin-bottom: 12pt;
    }
    .title-main {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      font-weight: bold;
      text-decoration: underline;
    }
    .title-nomor {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      font-weight: normal;
      margin-top: 2pt;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      margin-left: 16pt;
    }
    .data-table td {
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      padding: 1.5pt 2pt;
      vertical-align: top;
    }
    .page2-title {
      font-family: Tahoma, Geneva, sans-serif;
      text-align: center;
      font-weight: bold;
      font-size: 11pt;
      margin-bottom: 12pt;
    }
    .mutasi-box-table {
      width: 100%;
      border-collapse: collapse;
      border: 1pt solid #000000;
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
    }
    .mutasi-box-table th,
    .mutasi-box-table td {
      border: 1pt solid #000000;
      font-family: Tahoma, Geneva, sans-serif;
      font-size: 11pt;
      padding: 8pt 10pt;
      vertical-align: top;
    }
  </style>
</head>
<body>
  <div class="Section1">
    <!-- KOP SURAT PERSIS DOKUMEN ASLI -->
    <table class="kop-table">
      <tr>
        <td style="width: 110pt; text-align: left; vertical-align: middle; padding-left: 2pt;">
          <img src="${embeddedLogo}" width="125" height="116" alt="Logo SMP Bhinneka Tunggal Ika" />
        </td>
        <td style="vertical-align: middle; text-align: center; padding-right: 18pt;">
          <div class="kop-yayasan">YAYASAN DARUT TAQWA</div>
          <div class="kop-sekolah">SMP BHINNEKA TUNGGAL IKA</div>
          <div class="kop-akreditasi">
            Terakreditasi <span class="kop-akreditasi-quote">&ldquo;A&rdquo;</span>
          </div>
          <div class="kop-kecamatan">SENGONAGUNG PURWOSARI PASURUAN</div>
          <div class="kop-nss">
            NSS : 20.2.05.19.08.135 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; NPSN : ${profile.npsn || '20570884'}
          </div>
          <div class="kop-web">
            ${profile.website || 'www.smpbhinnekatunggalika.sch.id'} email : <u>${profile.email_resmi || 'smpbhinnekatunggalika@gmail.com'}</u>
          </div>
        </td>
      </tr>
    </table>

    <div class="kop-address-bar">
      Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343) 613272 Fax (0343) 614405
    </div>

    <!-- ISI SURAT (TAHOMA 11pt) -->
    <div class="surat-body">
      <div class="title-block">
        <div class="title-main">SURAT MUTASI KELUAR</div>
        <div class="title-nomor">Nomor: ${nomorSurat}</div>
      </div>

      <table class="data-table">
        <tr>
          <td style="width: 18pt;">1.</td>
          <td style="width: 115pt;">Nama siswa</td>
          <td style="width: 10pt;">:</td>
          <td><b>${namaSiswa}</b></td>
        </tr>
        <tr>
          <td>2.</td>
          <td>NIS/ NISN</td>
          <td>:</td>
          <td>${nisNisn}</td>
        </tr>
        <tr>
          <td>3.</td>
          <td>Jenis kelamin</td>
          <td>:</td>
          <td>${jenisKelamin}</td>
        </tr>
        <tr>
          <td>4.</td>
          <td>Tempat tgl. lahir</td>
          <td>:</td>
          <td>${tempatTglLahir}</td>
        </tr>
        <tr>
          <td>5.</td>
          <td>Asal sekolah</td>
          <td>:</td>
          <td>${asalSekolah}</td>
        </tr>
        <tr>
          <td>6.</td>
          <td>Masuk sekolah ini</td>
          <td>:</td>
          <td>${masukSekolahIni}</td>
        </tr>
        <tr>
          <td>7.</td>
          <td>Diterima di kelas</td>
          <td>:</td>
          <td>${diterimaDiKelas}</td>
        </tr>
        <tr>
          <td>8.</td>
          <td>Tanggal pindah</td>
          <td>:</td>
          <td>${tanggalPindah}</td>
        </tr>
        <tr>
          <td>9.</td>
          <td>Pindah keluar karena</td>
          <td>:</td>
          <td>${alasanPindah}</td>
        </tr>
        <tr>
          <td>10.</td>
          <td>Pindah ke-</td>
          <td>:</td>
          <td>${pindahKe}</td>
        </tr>
        <tr>
          <td>11.</td>
          <td>Nama orang tua</td>
          <td>:</td>
          <td>${namaOrangTua}</td>
        </tr>
        <tr>
          <td>12.</td>
          <td>Alamat</td>
          <td>:</td>
          <td>${alamatSiswa}</td>
        </tr>
        <tr>
          <td>13.</td>
          <td>Keterangan</td>
          <td>:</td>
          <td>${keterangan}</td>
        </tr>
        <tr>
          <td></td>
          <td colspan="3" style="padding: 0;">
            <table style="width: 100%; border-collapse: collapse; font-family: Tahoma, Geneva, sans-serif; font-size: 11pt;">
              <tr>
                <td style="width: 18pt; padding: 1.5pt 0;">a.</td>
                <td style="width: 170pt; padding: 1.5pt 0;">Nama yang menanggung SPP</td>
                <td style="width: 10pt; padding: 1.5pt 0;">:</td>
                <td style="padding: 1.5pt 0;">${penanggungSpp}</td>
              </tr>
              <tr>
                <td style="padding: 1.5pt 0;">b.</td>
                <td style="padding: 1.5pt 0;">Uang SPP telah dibayar</td>
                <td style="padding: 1.5pt 0;">:</td>
                <td style="padding: 1.5pt 0;">${uangSppDibayar}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td>14.</td>
          <td>Catatan</td>
          <td>:</td>
          <td></td>
        </tr>
        <tr>
          <td></td>
          <td colspan="3" style="padding: 0;">
            <table style="width: 100%; border-collapse: collapse; font-family: Tahoma, Geneva, sans-serif; font-size: 11pt;">
              <tr>
                <td style="width: 18pt; vertical-align: top; padding: 1.5pt 0;">a.</td>
                <td style="padding: 1.5pt 0;">
                  Lampiran keterangan ini terdiri dari:<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;1. Surat Mutasi<br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;2. Buku Raport
                </td>
              </tr>
              <tr>
                <td style="width: 18pt; vertical-align: top; padding-top: 8pt;">b.</td>
                <td style="padding-top: 8pt;">
                  Setelah Keluar, siswa bersangkutan tidak dapat diterima kembali di SMP Bhinneka Tunggal Ika Sengonagung Purwosari Pasuruan.
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <p style="margin-top: 14pt; margin-left: 34pt; font-family: Tahoma, Geneva, sans-serif; font-size: 11pt;">
        Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana semestinya.
      </p>

      <!-- TANDA TANGAN HALAMAN 1 -->
      <table style="width: 100%; border-collapse: collapse; margin-top: 14pt; font-family: Tahoma, Geneva, sans-serif; font-size: 11pt;">
        <tr>
          <td style="width: 54%;"></td>
          <td style="width: 46%; font-family: Tahoma, Geneva, sans-serif; font-size: 11pt;">
            <div>${kotaTanggalSurat}</div>
            <div>Mengetahui,</div>
            <div>Kepala SMP Bhinneka Tunggal Ika</div>
            <br/><br/><br/><br/>
            <div><b><u>${kepalaSekolah}</u></b></div>
          </td>
        </tr>
      </table>

      <div style="margin-top: 26pt; font-family: Tahoma, Geneva, sans-serif; font-size: 10pt; font-style: italic;">
        <div>No. WA Operator Dapodik</div>
        <div><b><u>${waOperator}</u></b> (${namaOperator})</div>
      </div>

      <!-- HALAMAN 2: KETERANGAN PINDAH SEKOLAH -->
      <br clear="all" style="page-break-before: always; mso-break-type: section-break;" />

      <div class="page2-title">
        <div>KETERANGAN PINDAH SEKOLAH</div>
        <div style="margin-top: 4pt;">Nama Peserta Didik : ${namaSiswa}</div>
      </div>

      <table class="mutasi-box-table">
        <tr>
          <th colspan="3" style="text-align: center; font-weight: bold; padding: 6pt;">
            MUTASI KELUAR
          </th>
        </tr>
        <tr>
          <th style="width: 26%; text-align: center; vertical-align: middle;">
            Kelas yang<br/>Ditinggalkan
          </th>
          <th style="width: 27%; text-align: center; vertical-align: middle;">
            Alasan Mutasi Keluar
          </th>
          <th style="width: 47%; text-align: center; vertical-align: middle;">
            Tanda Tangan Kepala Sekolah,<br/>
            Stempel Sekolah,<br/>
            dan Tanda Tangan Orang Tua/Wali
          </th>
        </tr>
        <tr>
          <td style="text-align: center; vertical-align: middle; height: 190pt;">
            ${kelasDitinggalkan}
          </td>
          <td style="text-align: center; vertical-align: middle;">
            ${alasanPindah}
          </td>
          <td style="vertical-align: top; line-height: 1.4;">
            <div>${kotaTanggalSurat}</div>
            <div>Kepala Sekolah</div>
            <br/><br/><br/>
            <div><b>${kepalaSekolah}</b></div>
            <br/>
            <div>Orangtua/Wali</div>
            <br/><br/><br/>
            <div>${namaOrangTua.toUpperCase()}</div>
          </td>
        </tr>
        <tr>
          <td style="height: 190pt;">&nbsp;</td>
          <td>&nbsp;</td>
          <td style="vertical-align: top; line-height: 1.4;">
            <div>…………………, &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/</div>
            <div>Kepala Sekolah</div>
            <br/><br/><br/>
            <div>…....................................................</div>
            <br/>
            <div>Orangtua/Wali</div>
            <br/><br/><br/>
            <div>…....................................................</div>
          </td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', wordHtml], {
      type: 'application/msword;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/65 backdrop-blur-xs">
      {/* Print-specific F4 Page Rule */}
      <style>{`
        @media print {
          @page {
            size: 215.9mm 330.2mm;
            margin: 10mm 15mm 12mm 15mm;
          }
          body {
            background: #ffffff !important;
          }
        }
      `}</style>

      <div className="bg-slate-100 rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[95vh] print:shadow-none print:border-none print:max-h-none print:bg-white">
        {/* Top Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#101D35] text-white flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 block">
              SURAT MUTASI KELUAR · FONT TAHOMA 11PT · KERTAS F4 (215 × 330 MM)
            </span>
            <h3 className="font-bold text-sm sm:text-base">
              Surat Mutasi Keluar — {namaSiswa}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveMode(activeMode === 'preview' ? 'edit' : 'preview')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeMode === 'edit'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
              }`}
            >
              {activeMode === 'edit' ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Pratinjau Surat</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Isi / Nomor Surat</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => handlePdfAction('save')}
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPdf ? 'Memproses PDF...' : 'Simpan PDF (F4)'}</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => handlePdfAction('print')}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak PDF (F4)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadWordDoc}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Word (.doc)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 space-y-6 print:p-0 print:overflow-visible">
          {activeMode === 'edit' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 print:hidden">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Sesuaikan Data Surat Mutasi Keluar Sebelum Diunduh ke Word (.doc)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Data otomatis diambil dari Buku Induk Siswa &amp; Transaksi Mutasi Keluar. Anda dapat menyesuaikan teks di bawah ini bila diperlukan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMode('preview')}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Selesai Edit</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Surat Mutasi</label>
                  <input
                    type="text"
                    value={nomorSurat}
                    onChange={e => setNomorSurat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">1. Nama Siswa</label>
                  <input
                    type="text"
                    value={namaSiswa}
                    onChange={e => setNamaSiswa(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">2. NIS / NISN</label>
                  <input
                    type="text"
                    value={nisNisn}
                    onChange={e => setNisNisn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">3. Jenis Kelamin</label>
                  <input
                    type="text"
                    value={jenisKelamin}
                    onChange={e => setJenisKelamin(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">4. Tempat Tgl. Lahir</label>
                  <input
                    type="text"
                    value={tempatTglLahir}
                    onChange={e => setTempatTglLahir(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">5. Asal Sekolah</label>
                  <input
                    type="text"
                    value={asalSekolah}
                    onChange={e => setAsalSekolah(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">6. Masuk Sekolah Ini (Tahun)</label>
                  <input
                    type="text"
                    value={masukSekolahIni}
                    onChange={e => setMasukSekolahIni(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">7. Diterima di Kelas (Hal. 1)</label>
                  <input
                    type="text"
                    value={diterimaDiKelas}
                    onChange={e => setDiterimaDiKelas(e.target.value)}
                    placeholder="Contoh: IX (Sembilan)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kelas yang Ditinggalkan (Hal. 2)</label>
                  <input
                    type="text"
                    value={kelasDitinggalkan}
                    onChange={e => setKelasDitinggalkan(e.target.value)}
                    placeholder="Contoh: Kelas IX (Sembilan) G"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">8. Tanggal Pindah</label>
                  <input
                    type="text"
                    value={tanggalPindah}
                    onChange={e => setTanggalPindah(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">9. Pindah Keluar Karena</label>
                  <input
                    type="text"
                    value={alasanPindah}
                    onChange={e => setAlasanPindah(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">10. Pindah Ke-</label>
                  <input
                    type="text"
                    value={pindahKe}
                    onChange={e => setPindahKe(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">11. Nama Orang Tua</label>
                  <input
                    type="text"
                    value={namaOrangTua}
                    onChange={e => {
                      setNamaOrangTua(e.target.value);
                      setPenanggungSpp(e.target.value);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">12. Alamat</label>
                  <input
                    type="text"
                    value={alamatSiswa}
                    onChange={e => setAlamatSiswa(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">13. Keterangan</label>
                  <input
                    type="text"
                    value={keterangan}
                    onChange={e => setKeterangan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">13a. Nama Penanggung SPP</label>
                  <input
                    type="text"
                    value={penanggungSpp}
                    onChange={e => setPenanggungSpp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">13b. Uang SPP Telah Dibayar</label>
                  <input
                    type="text"
                    value={uangSppDibayar}
                    onChange={e => setUangSppDibayar(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tempat &amp; Tanggal Tanda Tangan</label>
                  <input
                    type="text"
                    value={kotaTanggalSurat}
                    onChange={e => setKotaTanggalSurat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. WA Operator Dapodik</label>
                  <input
                    type="text"
                    value={waOperator}
                    onChange={e => setWaOperator(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Operator Dapodik</label>
                  <input
                    type="text"
                    value={namaOperator}
                    onChange={e => setNamaOperator(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}

          {/* HALAMAN 1: SURAT MUTASI KELUAR (KERTAS F4: 215mm x 330mm, FONT TAHOMA 11PT) */}
          <div className="bg-white mx-auto shadow-md border border-slate-200 px-[15mm] py-[10mm] w-full max-w-[215.9mm] min-h-[330.2mm] text-black rounded-sm print:shadow-none print:border-none print:p-0">
            {/* KOP SURAT SAMA PERSIS DENGAN DOKUMEN ASLI */}
            <div className="flex items-center gap-3 pb-1">
              <div className="w-[130px] h-[121px] shrink-0 flex items-center justify-center">
                <img
                  src={logoDataUri}
                  alt="Logo SMP Bhinneka Tunggal Ika"
                  className="w-[130px] h-[121px] object-contain"
                />
              </div>
              <div className="flex-1 text-center text-[#1F497D] pr-4">
                <div className="font-[Cambria,'Times_New_Roman',serif] text-[20pt] font-bold leading-[1.08]">
                  YAYASAN DARUT TAQWA
                </div>
                <div className="font-['Bodoni_MT_Black','Bodoni_MT','Arial_Black',Georgia,serif] text-[18pt] font-black leading-[1.12]">
                  SMP BHINNEKA TUNGGAL IKA
                </div>
                <div className="font-['High_Tower_Text',Georgia,'Times_New_Roman',serif] text-[14pt] italic font-bold leading-[1.12]">
                  Terakreditasi{' '}
                  <span className="font-['Californian_FB',Georgia,'Times_New_Roman',serif]">
                    &ldquo;A&rdquo;
                  </span>
                </div>
                <div className="font-['Calisto_MT',Georgia,'Times_New_Roman',serif] text-[13pt] font-bold leading-[1.15]">
                  SENGONAGUNG PURWOSARI PASURUAN
                </div>
                <div className="font-['Britannic_Bold','Arial_Narrow',Arial,sans-serif] text-[10pt] font-bold leading-[1.18]">
                  NSS : 20.2.05.19.08.135 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; NPSN : {profile.npsn || '20570884'}
                </div>
                <div className="font-[Calibri,Arial,sans-serif] text-[12pt] font-bold leading-[1.2]">
                  {profile.website || 'www.smpbhinnekatunggalika.sch.id'} email :{' '}
                  <span className="underline">
                    {profile.email_resmi || 'smpbhinnekatunggalika@gmail.com'}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-y-[1.5pt] border-[#1F497D] py-[2pt] text-center font-[Candara,Calibri,sans-serif] text-[10pt] font-bold text-[#1F497D] mb-4">
              Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343) 613272 Fax (0343) 614405
            </div>

            {/* ISI SURAT: FONT TAHOMA UKURAN 11PT */}
            <div className="font-[Tahoma,Geneva,sans-serif] text-[11pt] text-black leading-[1.35]">
              {/* Judul Surat */}
              <div className="text-center mb-4">
                <div className="font-bold underline uppercase text-[11pt]">
                  SURAT MUTASI KELUAR
                </div>
                <div className="text-[11pt] mt-0.5">Nomor: {nomorSurat}</div>
              </div>

              {/* Daftar 1 - 14 */}
              <div className="space-y-[2px] pl-4">
                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">1.</span>
                    <span>Nama siswa</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span className="font-bold">{namaSiswa}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">2.</span>
                    <span>NIS/ NISN</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{nisNisn}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">3.</span>
                    <span>Jenis kelamin</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{jenisKelamin}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">4.</span>
                    <span>Tempat tgl. lahir</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{tempatTglLahir}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">5.</span>
                    <span>Asal sekolah</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{asalSekolah}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">6.</span>
                    <span>Masuk sekolah ini</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{masukSekolahIni}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">7.</span>
                    <span>Diterima di kelas</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{diterimaDiKelas}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">8.</span>
                    <span>Tanggal pindah</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{tanggalPindah}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">9.</span>
                    <span>Pindah keluar karena</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{alasanPindah}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">10.</span>
                    <span>Pindah ke-</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{pindahKe}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">11.</span>
                    <span>Nama orang tua</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{namaOrangTua}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">12.</span>
                    <span>Alamat</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{alamatSiswa}</span>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">13.</span>
                    <span>Keterangan</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                    <span>{keterangan}</span>
                  </div>
                </div>

                <div className="pl-7 space-y-[2px]">
                  <div className="grid grid-cols-12">
                    <div className="col-span-5 flex">
                      <span className="w-6 shrink-0">a.</span>
                      <span>Nama yang menanggung SPP</span>
                    </div>
                    <div className="col-span-7 flex">
                      <span className="w-3 shrink-0">:</span>
                      <span>{penanggungSpp}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-12">
                    <div className="col-span-5 flex">
                      <span className="w-6 shrink-0">b.</span>
                      <span>Uang SPP telah dibayar</span>
                    </div>
                    <div className="col-span-7 flex">
                      <span className="w-3 shrink-0">:</span>
                      <span>{uangSppDibayar}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 flex">
                    <span className="w-7 shrink-0">14.</span>
                    <span>Catatan</span>
                  </div>
                  <div className="col-span-8 flex">
                    <span className="w-3 shrink-0">:</span>
                  </div>
                </div>

                <div className="pl-7 space-y-2">
                  <div className="flex">
                    <span className="w-6 shrink-0">a.</span>
                    <div>
                      <div>Lampiran keterangan ini terdiri dari:</div>
                      <div className="pl-5">1. Surat Mutasi</div>
                      <div className="pl-5">2. Buku Raport</div>
                    </div>
                  </div>
                  <div className="flex">
                    <span className="w-6 shrink-0">b.</span>
                    <div>
                      Setelah Keluar, siswa bersangkutan tidak dapat diterima kembali di SMP Bhinneka Tunggal Ika Sengonagung Purwosari Pasuruan.
                    </div>
                  </div>
                </div>

                <div className="pt-4 pl-7">
                  Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana semestinya.
                </div>
              </div>

              {/* Tanda Tangan Halaman 1 */}
              <div className="mt-7 grid grid-cols-12 text-[11pt]">
                <div className="col-span-6" />
                <div className="col-span-6 space-y-0.5">
                  <div>{kotaTanggalSurat}</div>
                  <div>Mengetahui,</div>
                  <div>Kepala SMP Bhinneka Tunggal Ika</div>
                  <div className="h-20" />
                  <div className="font-bold underline">{kepalaSekolah}</div>
                </div>
              </div>

              <div className="mt-8 text-[10pt] italic">
                <div>No. WA Operator Dapodik</div>
                <div>
                  <strong className="underline">{waOperator}</strong> ({namaOperator})
                </div>
              </div>
            </div>
          </div>

          {/* HALAMAN 2: KETERANGAN PINDAH SEKOLAH (KERTAS F4, FONT TAHOMA 11PT) */}
          <div className="bg-white mx-auto shadow-md border border-slate-200 px-[15mm] py-[12mm] w-full max-w-[215.9mm] min-h-[330.2mm] text-black rounded-sm font-[Tahoma,Geneva,sans-serif] text-[11pt] print:shadow-none print:border-none print:p-0 print:break-before-page">
            <div className="text-center font-bold text-[11pt] mb-5 space-y-1">
              <div>KETERANGAN PINDAH SEKOLAH</div>
              <div>Nama Peserta Didik : {namaSiswa}</div>
            </div>

            <table className="w-full border-collapse border border-black text-[11pt]">
              <thead>
                <tr>
                  <th colSpan={3} className="border border-black py-2 px-3 text-center font-bold">
                    MUTASI KELUAR
                  </th>
                </tr>
                <tr>
                  <th className="border border-black py-3 px-3 text-center font-bold w-[26%]">
                    Kelas yang
                    <br />
                    Ditinggalkan
                  </th>
                  <th className="border border-black py-3 px-3 text-center font-bold w-[28%]">
                    Alasan Mutasi Keluar
                  </th>
                  <th className="border border-black py-3 px-3 text-center font-bold w-[46%]">
                    Tanda Tangan Kepala Sekolah,
                    <br />
                    Stempel Sekolah,
                    <br />
                    dan Tanda Tangan Orang Tua/Wali
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black p-4 text-center align-middle">
                    {kelasDitinggalkan}
                  </td>
                  <td className="border border-black p-4 text-center align-middle">
                    {alasanPindah}
                  </td>
                  <td className="border border-black p-4 align-top space-y-1">
                    <div>{kotaTanggalSurat}</div>
                    <div>Kepala Sekolah</div>
                    <div className="h-14" />
                    <div className="font-bold">{kepalaSekolah}</div>
                    <div className="h-4" />
                    <div>Orangtua/Wali</div>
                    <div className="h-14" />
                    <div>{namaOrangTua.toUpperCase()}</div>
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-4 h-64" />
                  <td className="border border-black p-4" />
                  <td className="border border-black p-4 align-top space-y-1">
                    <div>…………………, &nbsp;&nbsp;&nbsp;&nbsp;/ &nbsp;&nbsp;&nbsp;&nbsp;/</div>
                    <div>Kepala Sekolah</div>
                    <div className="h-14" />
                    <div>…....................................................</div>
                    <div className="h-4" />
                    <div>Orangtua/Wali</div>
                    <div className="h-14" />
                    <div>…....................................................</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span className="text-xs text-slate-500">
            Ukuran Kertas: <strong>F4 / Folio (215 × 330 mm)</strong> · Font Isi Surat: <strong>Tahoma 11pt</strong> · Font KOP Surat: <strong>Sesuai Dokumen Asli</strong>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => handlePdfAction('save')}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPdf ? 'Memproses PDF...' : 'Simpan PDF (F4)'}</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => handlePdfAction('print')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak PDF (F4)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadWordDoc}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
