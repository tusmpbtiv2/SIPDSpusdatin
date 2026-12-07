import { jsPDF } from 'jspdf';
import { Siswa } from '../types';
import { getSchoolProfile } from './schoolService';
import { formatDateDMY, mapIncomeToRange } from '../utils/formatters';

/**
 * Generates and downloads an official F4 (215mm x 330mm / Folio) PDF document
 * containing the complete 59-column student biodata for each selected student.
 */
export function printStudentBiodataF4(student: Siswa): void {
  generateBiodataF4Pdf([student]);
}

export function generateBiodataF4Pdf(students: Siswa[]): void {
  if (!students || students.length === 0) return;

  // F4 / Folio dimensions in mm: 215mm width x 330mm height
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [215, 330]
  });

  const pageWidth = 215;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const schoolProfile = getSchoolProfile();

  students.forEach((siswa, index) => {
    if (index > 0) {
      doc.addPage([215, 330], 'portrait');
    }

    let y = 14;

    // 1. KOP SURAT SEKOLAH
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 41, 66); // Deep Navy
    doc.text('PEMERINTAH DAERAH / KEMENTERIAN PENDIDIKAN', pageWidth / 2, y, { align: 'center' });

    y += 5.5;
    doc.setFontSize(15);
    doc.text(schoolProfile.nama_sekolah.toUpperCase(), pageWidth / 2, y, { align: 'center' });

    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(60, 60, 60);
    doc.text(
      `NPSN: ${schoolProfile.npsn} · ${schoolProfile.status_akreditasi} · Email: ${schoolProfile.email_resmi}`,
      pageWidth / 2,
      y,
      { align: 'center' }
    );

    y += 4;
    doc.text(
      `${schoolProfile.alamat} · Telp: ${schoolProfile.telepon}`,
      pageWidth / 2,
      y,
      { align: 'center' }
    );

    y += 3.5;
    doc.setDrawColor(15, 41, 66);
    doc.setLineWidth(0.7);
    doc.line(marginX, y, pageWidth - marginX, y);
    doc.setLineWidth(0.2);
    doc.line(marginX, y + 1, pageWidth - marginX, y + 1);

    // 2. JUDUL DOKUMEN
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('LEMBAR BUKU INDUK / BIODATA LENGKAP SISWA', pageWidth / 2, y, { align: 'center' });

    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(
      `Tahun Ajaran ${schoolProfile.tahun_ajaran} (${schoolProfile.semester_aktif}) · Ukuran Kertas: F4 (215 x 330 mm)`,
      pageWidth / 2,
      y,
      { align: 'center' }
    );

    y += 5;

    // Helper for section header
    const drawSectionHeader = (title: string) => {
      doc.setFillColor(15, 41, 66);
      doc.rect(marginX, y, contentWidth, 5.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(title, marginX + 2.5, y + 3.8);
      y += 7.5;
    };

    // Helper for 2-column row of key-value pairs
    const drawTwoColRow = (
      label1: string,
      val1: string | undefined,
      label2: string,
      val2: string | undefined
    ) => {
      doc.setFontSize(8);
      const col1X = marginX + 1;
      const val1X = marginX + 38;
      const col2X = marginX + contentWidth / 2 + 2;
      const val2X = col2X + 38;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(90, 100, 115);
      doc.text(label1, col1X, y);
      doc.text(':', val1X - 2, y);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const cleanVal1 = String(val1 || '-').slice(0, 36);
      doc.text(cleanVal1, val1X, y);

      if (label2) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(90, 100, 115);
        doc.text(label2, col2X, y);
        doc.text(':', val2X - 2, y);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        const cleanVal2 = String(val2 || '-').slice(0, 36);
        doc.text(cleanVal2, val2X, y);
      }

      // Subtle hairline divider
      doc.setDrawColor(235, 238, 242);
      doc.setLineWidth(0.15);
      doc.line(marginX, y + 1.4, pageWidth - marginX, y + 1.4);

      y += 4.6;
    };

    const drawFullWidthRow = (label: string, val: string | undefined) => {
      doc.setFontSize(8);
      const col1X = marginX + 1;
      const val1X = marginX + 38;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(90, 100, 115);
      doc.text(label, col1X, y);
      doc.text(':', val1X - 2, y);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const cleanVal = String(val || '-').slice(0, 95);
      doc.text(cleanVal, val1X, y);

      doc.setDrawColor(235, 238, 242);
      doc.setLineWidth(0.15);
      doc.line(marginX, y + 1.4, pageWidth - marginX, y + 1.4);

      y += 4.6;
    };

    // SECTION A: IDENTITAS & REGISTRASI SISWA
    drawSectionHeader('A. Identitas Pribadi & Registrasi Siswa');
    drawFullWidthRow('Nama Lengkap Siswa', siswa.nama_lengkap);
    drawTwoColRow('Kelas / Rombel', siswa.rombel, 'Status Aktif', siswa.status === 'aktif' ? 'Aktif' : siswa.status);
    drawTwoColRow('NIS', siswa.nis, 'NISN', siswa.nisn);
    drawTwoColRow('ID Yayasan', siswa.id_yys, 'Kamar / Asrama', siswa.kamar);
    drawTwoColRow('NIK Siswa', siswa.nik_siswa, 'Nomor KK', siswa.no_kk);
    drawTwoColRow(
      'Jenis Kelamin',
      siswa.jenis_kelamin === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)',
      'Agama',
      siswa.agama
    );
    drawTwoColRow('Tempat Lahir', siswa.tempat_lahir, 'Tanggal Lahir', formatDateDMY(siswa.tanggal_lahir));
    drawTwoColRow('Tanggal Masuk', formatDateDMY(siswa.tanggal_masuk), 'Angkatan', siswa.angkatan || siswa.tahun_masuk);

    y += 1.5;

    // SECTION B: DATA FISIK, KESEHATAN & KELUARGA
    drawSectionHeader('B. Data Fisik, Kesehatan & Status Keluarga');
    drawTwoColRow(
      'Berat Badan',
      siswa.berat_badan ? `${siswa.berat_badan} kg` : '-',
      'Tinggi Badan',
      siswa.tinggi_badan ? `${siswa.tinggi_badan} cm` : '-'
    );
    drawTwoColRow('Riwayat Penyakit', siswa.riwayat_penyakit, 'Kewarganegaraan', siswa.kewarganegaraan);
    drawTwoColRow('Status Anak', siswa.status_anak, 'Anak Ke-', siswa.anak_ke);
    drawTwoColRow(
      'Jml Saudara Kandung',
      siswa.jml_saudara_kandung,
      'Jml Saudara Tiri',
      siswa.jml_saudara_tiri
    );

    y += 1.5;

    // SECTION C: ALAMAT & DOMISILI SISWA
    drawSectionHeader('C. Alamat & Domisili Siswa');
    drawTwoColRow('Jalan / Dusun', siswa.jalan_dusun, 'RT / RW', siswa.rt_rw);
    drawTwoColRow('Desa / Kelurahan', siswa.kelurahan, 'Kecamatan', siswa.kecamatan);
    drawTwoColRow('Kota / Kabupaten', siswa.kab_kota, 'Provinsi', siswa.provinsi);
    drawTwoColRow('Kode Pos', siswa.kode_pos, '', '');
    drawFullWidthRow('Alamat Lengkap', siswa.alamat);

    y += 1.5;

    // SECTION D: SEKOLAH ASAL (SD/MI) & IJAZAH
    drawSectionHeader('D. Data Sekolah Asal (SD/MI) & Ijazah');
    drawTwoColRow('Jenjang Asal', siswa.jenjang_asal, 'NPSN Asal Sekolah', siswa.npsn_asal_sekolah);
    drawFullWidthRow('Nama Asal Sekolah', siswa.nama_asal_sekolah);
    drawTwoColRow('No. Ijazah SD/MI', siswa.no_ijazah_sd, 'Tgl Penerbitan Ijazah', formatDateDMY(siswa.tgl_ijazah_sd));
    drawTwoColRow('Kecamatan Asal', siswa.kecamatan_asal_sekolah, 'Kabupaten Asal', siswa.kabupaten_asal_sekolah);
    drawFullWidthRow('Provinsi Asal Sekolah', siswa.provinsi_asal_sekolah);

    y += 1.5;

    // SECTION E: DATA AYAH KANDUNG
    drawSectionHeader('E. Data Ayah Kandung');
    drawTwoColRow('Nama Ayah', siswa.nama_ayah, 'NIK Ayah', siswa.nik_ayah);
    drawTwoColRow('Tempat Lahir Ayah', siswa.tempat_lahir_ayah, 'Tgl Lahir Ayah', formatDateDMY(siswa.tgl_lahir_ayah));
    drawTwoColRow('Pendidikan Ayah', siswa.pendidikan_ayah, 'Pekerjaan Ayah', siswa.pekerjaan_ayah);
    drawTwoColRow('No. WA Ayah', siswa.no_wa_ayah, 'Penghasilan Ayah', mapIncomeToRange(siswa.penghasilan_ayah));

    y += 1.5;

    // SECTION F: DATA IBU KANDUNG
    drawSectionHeader('F. Data Ibu Kandung');
    drawTwoColRow('Nama Ibu Kandung', siswa.nama_ibu, 'NIK Ibu', siswa.nik_ibu);
    drawTwoColRow('Tempat Lahir Ibu', siswa.tempat_lahir_ibu, 'Tgl Lahir Ibu', formatDateDMY(siswa.tgl_lahir_ibu));
    drawTwoColRow('Pendidikan Ibu', siswa.pendidikan_ibu, 'Pekerjaan Ibu', siswa.pekerjaan_ibu);
    drawTwoColRow('No. WA Ibu', siswa.no_wa_ibu, 'Penghasilan Ibu', mapIncomeToRange(siswa.penghasilan_ibu));

    y += 1.5;

    // SECTION G: DATA WALI MURID
    drawSectionHeader('G. Data Wali Siswa');
    drawTwoColRow('Nama Wali', siswa.nama_wali, 'NIK Wali', siswa.nik_wali);
    drawTwoColRow('Pekerjaan Wali', siswa.pekerjaan_wali, 'Penghasilan Wali', mapIncomeToRange(siswa.penghasilan_wali));
    drawFullWidthRow('No. HP Wali', siswa.no_hp_orangtua);

    // 3. TANDA TANGAN & PENGESAHAN (BOTTOM OF F4 SHEET)
    y = Math.max(y + 6, 286);

    const todayStr = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);

    // Left signature: Orang Tua / Wali
    doc.text('Mengetahui,', marginX + 8, y);
    doc.text('Orang Tua / Wali Siswa', marginX + 8, y + 4);
    doc.text(`( ${siswa.nama_wali || siswa.nama_ayah || '....................................'} )`, marginX + 8, y + 23);

    // Photo 3x4 placeholder box in center
    doc.setDrawColor(160, 160, 160);
    doc.setLineWidth(0.3);
    doc.rect(pageWidth / 2 - 13, y - 2, 26, 32);
    doc.setFontSize(7.5);
    doc.setTextColor(130, 130, 130);
    doc.text('Pas Foto', pageWidth / 2, y + 12, { align: 'center' });
    doc.text('3 x 4 cm', pageWidth / 2, y + 16, { align: 'center' });

    // Right signature: Kepala Sekolah
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);
    const rightColX = pageWidth - marginX - 58;
    doc.text(todayStr, rightColX, y);
    doc.text(`Kepala ${schoolProfile.nama_sekolah}`, rightColX, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.text(schoolProfile.kepala_sekolah, rightColX, y + 23);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`NIP. ${schoolProfile.nip_kepala_sekolah}`, rightColX, y + 27);
  });

  const filename =
    students.length === 1
      ? `BIODATA_F4_${students[0].nisn}_${students[0].nama_lengkap.replace(/\s+/g, '_').toUpperCase()}.pdf`
      : `BIODATA_F4_KOLEKTIF_${students.length}_SISWA_${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(filename);
}

export interface SuratMutasiKeluarPdfPayload {
  nomorSurat: string;
  namaSiswa: string;
  nisNisn: string;
  jenisKelamin: string;
  tempatTglLahir: string;
  asalSekolah: string;
  masukSekolahIni: string;
  diterimaDiKelas: string;
  kelasDitinggalkan: string;
  tanggalPindah: string;
  alasanPindah: string;
  pindahKe: string;
  namaOrangTua: string;
  alamatSiswa: string;
  keterangan: string;
  penanggungSpp: string;
  uangSppDibayar: string;
  kotaTanggalSurat: string;
  kepalaSekolah: string;
  waOperator: string;
  namaOperator: string;
  npsnSekolah: string;
  websiteSekolah: string;
  emailSekolah: string;
  logoDataUri?: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || '-').split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.length > 0 ? lines : ['-'];
}

/**
 * Generates a 2-page F4 (215.9mm x 330.2mm) PDF for Surat Mutasi Keluar
 * with exact KOP Surat typography and Tahoma 11pt letter body.
 */
export async function generateSuratMutasiKeluarF4Pdf(
  payload: SuratMutasiKeluarPdfPayload,
  mode: 'save' | 'print' = 'save'
): Promise<void> {
  // F4 dimensions in points (72 pt/inch): 8.5in x 13in = 612pt x 936pt
  const PT_W = 612;
  const PT_H = 936;
  const SCALE = 3; // 216 DPI high-resolution rendering

  const createPageCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = PT_W * SCALE;
    canvas.height = PT_H * SCALE;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PT_W, PT_H);
    ctx.textBaseline = 'alphabetic';
    return { canvas, ctx };
  };

  const logoImg = await loadImageElement(payload.logoDataUri || '/assets/school-kop-logo.png');

  // ============================================================================
  // PAGE 1: SURAT MUTASI KELUAR
  // ============================================================================
  const page1 = createPageCanvas();
  const c1 = page1.ctx;

  // Draw Logo in KOP Surat (left side)
  if (logoImg) {
    c1.drawImage(logoImg, 32, 28, 98, 91);
  }

  // KOP Surat Text Center X (shifted slightly right of logo, matching original PDF)
  const kopCenterX = 338;
  const kopColor = '#1F497D';
  c1.fillStyle = kopColor;
  c1.strokeStyle = kopColor;

  // Line 1: YAYASAN DARUT TAQWA (Cambria Bold 20pt)
  c1.font = 'bold 20px Cambria, "Times New Roman", serif';
  c1.textAlign = 'center';
  c1.fillText('YAYASAN DARUT TAQWA', kopCenterX, 46);

  // Line 2: SMP BHINNEKA TUNGGAL IKA (Bodoni MT Black 18pt)
  c1.font = '900 18px "Bodoni MT Black", "Bodoni MT", "Arial Black", Georgia, serif';
  c1.fillText('SMP BHINNEKA TUNGGAL IKA', kopCenterX, 67);

  // Line 3: Terakreditasi “A” (High Tower Text Bold Italic 14pt + Californian FB Bold Italic 14pt)
  c1.font = 'italic bold 14px "High Tower Text", Georgia, "Times New Roman", serif';
  c1.fillText('Terakreditasi “A”', kopCenterX, 84);

  // Line 4: SENGONAGUNG PURWOSARI PASURUAN (Calisto MT Bold 13pt)
  c1.font = 'bold 13px "Calisto MT", Georgia, "Times New Roman", serif';
  c1.fillText('SENGONAGUNG PURWOSARI PASURUAN', kopCenterX, 100);

  // Line 5: NSS & NPSN (Britannic Bold 10pt)
  c1.font = 'bold 10px "Britannic Bold", "Arial Narrow", Arial, sans-serif';
  c1.fillText(
    `NSS : 20.2.05.19.08.135             NPSN : ${payload.npsnSekolah || '20570884'}`,
    kopCenterX,
    113
  );

  // Line 6: Website & Email (Calibri Bold 12pt)
  c1.font = 'bold 12px Calibri, Arial, sans-serif';
  const webPart = `${payload.websiteSekolah || 'www.smpbhinnekatunggalika.sch.id'} email : `;
  const emailPart = payload.emailSekolah || 'smpbhinnekatunggalika@gmail.com';
  const fullWebEmail = webPart + emailPart;
  c1.fillText(fullWebEmail, kopCenterX, 127);

  // Underline email part
  const fullW = c1.measureText(fullWebEmail).width;
  const emailW = c1.measureText(emailPart).width;
  const emailStartX = kopCenterX + fullW / 2 - emailW;
  c1.lineWidth = 0.85;
  c1.beginPath();
  c1.moveTo(emailStartX, 129);
  c1.lineTo(emailStartX + emailW, 129);
  c1.stroke();

  // Line 7: Address Bar with top & bottom horizontal blue lines (Candara Bold 10pt)
  const barLeft = 30;
  const barRight = PT_W - 30;
  c1.lineWidth = 1.4;
  c1.beginPath();
  c1.moveTo(barLeft, 138);
  c1.lineTo(barRight, 138);
  c1.moveTo(barLeft, 154);
  c1.lineTo(barRight, 154);
  c1.stroke();

  c1.font = 'bold 10px Candara, Calibri, Arial, sans-serif';
  c1.fillText(
    'Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343) 613272 Fax (0343) 614405',
     PT_W / 2,
    149
  );

  // ============================================================================
  // SURAT MUTASI KELUAR BODY (Tahoma 11pt)
  // ============================================================================
  c1.fillStyle = '#000000';
  c1.strokeStyle = '#000000';

  // Title: SURAT MUTASI KELUAR (Tahoma Bold 11pt, Underlined)
  let y = 181;
  c1.font = 'bold 11px Tahoma, Geneva, sans-serif';
  c1.textAlign = 'center';
  const titleText = 'SURAT MUTASI KELUAR';
  c1.fillText(titleText, PT_W / 2, y);
  const titleW = c1.measureText(titleText).width;
  c1.lineWidth = 0.9;
  c1.beginPath();
  c1.moveTo(PT_W / 2 - titleW / 2, y + 2);
  c1.lineTo(PT_W / 2 + titleW / 2, y + 2);
  c1.stroke();

  // Nomor Surat (Tahoma 11pt)
  y += 15.5;
  c1.font = '11px Tahoma, Geneva, sans-serif';
  c1.fillText(`Nomor: ${payload.nomorSurat}`, PT_W / 2, y);

  // Numbered list 1 - 14 (Tahoma 11pt)
  y += 30;
  c1.textAlign = 'left';
  const numX = 46.3;
  const labelX = 64.3;
  const colonX = 172.3;
  const valX = 179.8;
  const maxValW = PT_W - valX - 34;
  const lineStep = 15.3;

  const drawMainRow = (numStr: string, label: string, val: string, boldValue = false) => {
    c1.font = '11px Tahoma, Geneva, sans-serif';
    c1.fillText(numStr, numX, y);
    c1.fillText(label, labelX, y);
    c1.fillText(':', colonX, y);

    c1.font = boldValue
      ? 'bold 11px Tahoma, Geneva, sans-serif'
      : '11px Tahoma, Geneva, sans-serif';
    const lines = wrapCanvasText(c1, val || '-', maxValW);
    lines.forEach((ln, idx) => {
      c1.fillText(ln, valX, y + idx * lineStep);
    });
    y += Math.max(1, lines.length) * lineStep;
  };

  drawMainRow('1.', 'Nama siswa', payload.namaSiswa, true);
  drawMainRow('2.', 'NIS/ NISN', payload.nisNisn);
  drawMainRow('3.', 'Jenis kelamin', payload.jenisKelamin);
  drawMainRow('4.', 'Tempat tgl. lahir', payload.tempatTglLahir);
  drawMainRow('5.', 'Asal sekolah', payload.asalSekolah);
  drawMainRow('6.', 'Masuk sekolah ini', payload.masukSekolahIni);
  drawMainRow('7.', 'Diterima di kelas', payload.diterimaDiKelas);
  drawMainRow('8.', 'Tanggal pindah', payload.tanggalPindah);
  drawMainRow('9.', 'Pindah keluar karena', payload.alasanPindah);
  drawMainRow('10.', 'Pindah ke-', payload.pindahKe);
  drawMainRow('11.', 'Nama orang tua', payload.namaOrangTua);
  drawMainRow('12.', 'Alamat', payload.alamatSiswa);
  drawMainRow('13.', 'Keterangan', payload.keterangan);

  // 13a & 13b
  c1.font = '11px Tahoma, Geneva, sans-serif';
  c1.fillText('a.', labelX, y);
  c1.fillText('Nama yang menanggung SPP', 82.3, y);
  c1.fillText(':', 244.4, y);
  c1.fillText(payload.penanggungSpp || '-', 251.8, y);
  y += lineStep;

  c1.fillText('b.', labelX, y);
  c1.fillText('Uang SPP telah dibayar', 82.3, y);
  c1.fillText(':', 244.4, y);
  c1.fillText(payload.uangSppDibayar || '-', 251.8, y);
  y += lineStep;

  // 14. Catatan
  c1.fillText('14.', numX, y);
  c1.fillText('Catatan', labelX, y);
  c1.fillText(':', colonX, y);
  y += lineStep;

  c1.fillText('a.', labelX, y);
  c1.fillText('Lampiran keterangan ini terdiri dari:', 82.3, y);
  y += lineStep;

  c1.fillText('1.', 82.3, y);
  c1.fillText('Surat Mutasi', 100.3, y);
  y += lineStep;

  c1.fillText('2.', 82.3, y);
  c1.fillText('Buku Raport', 100.3, y);
  y += lineStep * 1.6;

  c1.fillText('b.', labelX, y);
  const noteBLines = wrapCanvasText(
    c1,
    'Setelah Keluar, siswa bersangkutan tidak dapat diterima kembali di SMP Bhinneka Tunggal Ika Sengonagung Purwosari Pasuruan.',
    PT_W - 82.3 - 34
  );
  noteBLines.forEach((ln, idx) => {
    c1.fillText(ln, 82.3, y + idx * lineStep);
  });
  y += noteBLines.length * lineStep + lineStep;

  // Closing sentence
  c1.fillText(
    'Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana semestinya.',
    labelX,
    y
  );

  // Signature block Page 1
  y += lineStep * 2;
  const sigX = 332.6;
  c1.fillText(payload.kotaTanggalSurat, sigX, y);
  y += lineStep;
  c1.fillText('Mengetahui,', sigX, y);
  y += 13.5;
  c1.fillText('Kepala SMP Bhinneka Tunggal Ika', sigX, y);

  y += 66;
  c1.font = 'bold 11px Tahoma, Geneva, sans-serif';
  c1.fillText(payload.kepalaSekolah, sigX, y);
  const ksW = c1.measureText(payload.kepalaSekolah).width;
  c1.lineWidth = 0.85;
  c1.beginPath();
  c1.moveTo(sigX, y + 2);
  c1.lineTo(sigX + ksW, y + 2);
  c1.stroke();

  // Operator Dapodik footer (bottom left)
  const footerY = y + 48;
  c1.font = 'italic 10px Tahoma, Geneva, sans-serif';
  c1.fillText('No. WA Operator Dapodik', 30, footerY);

  c1.font = 'italic bold 10px Tahoma, Geneva, sans-serif';
  const waText = payload.waOperator || '0856 5583 8844';
  c1.fillText(waText, 30, footerY + 13);
  const waW = c1.measureText(waText).width;
  c1.beginPath();
  c1.moveTo(30, footerY + 14.5);
  c1.lineTo(30 + waW, footerY + 14.5);
  c1.stroke();

  c1.font = 'italic 10px Tahoma, Geneva, sans-serif';
  c1.fillText(` (${payload.namaOperator || 'P. Hadi'})`, 30 + waW + 2, footerY + 13);

  // ============================================================================
  // PAGE 2: KETERANGAN PINDAH SEKOLAH (Tahoma 11pt)
  // ============================================================================
  const page2 = createPageCanvas();
  const c2 = page2.ctx;
  c2.fillStyle = '#000000';
  c2.strokeStyle = '#000000';

  c2.font = 'bold 11px Tahoma, Geneva, sans-serif';
  c2.textAlign = 'center';
  c2.fillText('KETERANGAN PINDAH SEKOLAH', PT_W / 2, 56);
  c2.fillText(`Nama Peserta Didik : ${payload.namaSiswa}`, PT_W / 2, 73);

  // Table geometry
  const tLeft = 56;
  const tRight = PT_W - 50;
  const tWidth = tRight - tLeft;
  const col1W = Math.round(tWidth * 0.27);
  const col2W = Math.round(tWidth * 0.27);
  const col3W = tWidth - col1W - col2W;
  const col1X = tLeft;
  const col2X = col1X + col1W;
  const col3X = col2X + col2W;

  const r0Top = 94;
  const r1Top = r0Top + 22;
  const r2Top = r1Top + 58;
  const r3Top = r2Top + 250;
  const r3Bot = r3Top + 250;

  c2.lineWidth = 1;
  // Outer box
  c2.strokeRect(tLeft, r0Top, tWidth, r3Bot - r0Top);

  // Horizontal dividers
  [r1Top, r2Top, r3Top].forEach(ry => {
    c2.beginPath();
    c2.moveTo(tLeft, ry);
    c2.lineTo(tRight, ry);
    c2.stroke();
  });

  // Vertical dividers (from r1Top to r3Bot)
  [col2X, col3X].forEach(cx => {
    c2.beginPath();
    c2.moveTo(cx, r1Top);
    c2.lineTo(cx, r3Bot);
    c2.stroke();
  });

  // Header Row 0: MUTASI KELUAR
  c2.font = 'bold 11px Tahoma, Geneva, sans-serif';
  c2.textAlign = 'center';
  c2.fillText('MUTASI KELUAR', tLeft + tWidth / 2, r0Top + 15);

  // Header Row 1: 3 Columns
  c2.fillText('Kelas yang', col1X + col1W / 2, r1Top + 24);
  c2.fillText('Ditinggalkan', col1X + col1W / 2, r1Top + 39);

  c2.fillText('Alasan Mutasi Keluar', col2X + col2W / 2, r1Top + 32);

  c2.fillText('Tanda Tangan Kepala Sekolah,', col3X + col3W / 2, r1Top + 17);
  c2.fillText('Stempel Sekolah,', col3X + col3W / 2, r1Top + 32);
  c2.fillText('dan Tanda Tangan Orang Tua/Wali', col3X + col3W / 2, r1Top + 47);

  // Body Row 1 (Filled)
  c2.font = '11px Tahoma, Geneva, sans-serif';
  c2.textAlign = 'center';
  c2.fillText(payload.kelasDitinggalkan, col1X + col1W / 2, r2Top + 125);

  const alasanLines = wrapCanvasText(c2, payload.alasanPindah, col2W - 14);
  alasanLines.forEach((ln, idx) => {
    c2.fillText(ln, col2X + col2W / 2, r2Top + 125 + idx * 15);
  });

  c2.textAlign = 'left';
  const c3PadX = col3X + 8;
  c2.fillText(payload.kotaTanggalSurat, c3PadX, r2Top + 16);
  c2.fillText('Kepala Sekolah', c3PadX, r2Top + 32);

  c2.font = 'bold 11px Tahoma, Geneva, sans-serif';
  c2.fillText(payload.kepalaSekolah, c3PadX, r2Top + 112);

  c2.font = '11px Tahoma, Geneva, sans-serif';
  c2.fillText('Orangtua/Wali', c3PadX, r2Top + 148);
  c2.fillText((payload.namaOrangTua || '').toUpperCase(), c3PadX, r2Top + 226);

  // Body Row 2 (Blank template row)
  c2.fillText('…………………,        /        /', c3PadX, r3Top + 16);
  c2.fillText('Kepala Sekolah', c3PadX, r3Top + 32);
  c2.fillText('…....................................................', c3PadX, r3Top + 112);
  c2.fillText('Orangtua/Wali', c3PadX, r3Top + 148);
  c2.fillText('…....................................................', c3PadX, r3Top + 226);

  // Assemble F4 PDF (215.9mm x 330.2mm)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [215.9, 330.2]
  });

  const imgData1 = page1.canvas.toDataURL('image/jpeg', 0.96);
  pdf.addImage(imgData1, 'JPEG', 0, 0, 215.9, 330.2);

  pdf.addPage([215.9, 330.2], 'portrait');
  const imgData2 = page2.canvas.toDataURL('image/jpeg', 0.96);
  pdf.addImage(imgData2, 'JPEG', 0, 0, 215.9, 330.2);

  const safeName = (payload.namaSiswa || 'SISWA')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_');
  const nomorPrefix = (payload.nomorSurat.split('/')[0] || '001')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '');
  const pdfFileName = `${nomorPrefix}_Mutasi_Keluar_${safeName}.pdf`;

  if (mode === 'save') {
    pdf.save(pdfFileName);
    return;
  }

  // Mode === 'print': Print via clean hidden iframe with the rendered F4 pages,
  // and if printing inside sandboxed iframe is blocked, also save the PDF.
  try {
    const existingIframe = document.getElementById('sipds-f4-print-iframe');
    if (existingIframe) existingIframe.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'sipds-f4-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const docWin = iframe.contentWindow;
    const docDom = iframe.contentDocument || docWin?.document;
    if (docDom && docWin) {
      docDom.open();
      docDom.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${pdfFileName}</title>
  <style>
    @page {
      size: 215.9mm 330.2mm;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
    }
    .page-img {
      width: 215.9mm;
      height: 330.2mm;
      display: block;
      page-break-after: always;
    }
  </style>
</head>
<body>
  <img class="page-img" src="${imgData1}" />
  <img class="page-img" src="${imgData2}" />
</body>
</html>`);
      docDom.close();

      setTimeout(() => {
        try {
          docWin.focus();
          docWin.print();
        } catch {
          pdf.save(pdfFileName);
        }
      }, 350);
    } else {
      pdf.save(pdfFileName);
    }
  } catch {
    pdf.save(pdfFileName);
  }
}

export interface SuratKeteranganAktifStudentRow {
  namaLengkap: string;
  jenisKelamin: string;
  nisn: string;
  tempatTanggalLahir: string;
  kelas: string;
}

export interface SuratKeteranganAktifPdfPayload {
  nomorSurat: string;
  namaPenandatangan: string;
  jabatanPenandatangan: string;
  alamatSekolah: string;
  tahunAjaran: string;
  kotaTanggalSurat: string;
  npsnSekolah?: string;
  websiteSekolah?: string;
  emailSekolah?: string;
  logoDataUri?: string;
  students: SuratKeteranganAktifStudentRow[];
}

/**
 * Generates an official F4 (215.9mm x 330.2mm) PDF for Surat Keterangan Aktif Siswa
 * matching the official SMP Bhinneka Tunggal Ika letterhead and table format.
 */
export async function generateSuratKeteranganAktifF4Pdf(
  payload: SuratKeteranganAktifPdfPayload,
  mode: 'save' | 'print' = 'save'
): Promise<void> {
  const PT_W = 612;
  const PT_H = 936;
  const SCALE = 3;

  const createPageCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = PT_W * SCALE;
    canvas.height = PT_H * SCALE;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PT_W, PT_H);
    ctx.textBaseline = 'alphabetic';
    return { canvas, ctx };
  };

  const logoImg = await loadImageElement(payload.logoDataUri || '/assets/school-kop-logo.png');

  const drawKopSurat = (ctx: CanvasRenderingContext2D) => {
    if (logoImg) {
      ctx.drawImage(logoImg, 32, 28, 98, 91);
    }

    const kopCenterX = 338;
    const kopColor = '#1F497D';
    ctx.fillStyle = kopColor;
    ctx.strokeStyle = kopColor;

    // Line 1: YAYASAN DARUT TAQWA (Cambria Bold 20pt)
    ctx.font = 'bold 20px Cambria, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('YAYASAN DARUT TAQWA', kopCenterX, 46);

    // Line 2: SMP BHINNEKA TUNGGAL IKA (Bodoni MT Black 18pt)
    ctx.font = '900 18px "Bodoni MT Black", "Bodoni MT", "Arial Black", Georgia, serif';
    ctx.fillText('SMP BHINNEKA TUNGGAL IKA', kopCenterX, 67);

    // Line 3: Terakreditasi “A”
    ctx.font = 'italic bold 14px "High Tower Text", Georgia, "Times New Roman", serif';
    ctx.fillText('Terakreditasi “A”', kopCenterX, 84);

    // Line 4: SENGONAGUNG PURWOSARI PASURUAN
    ctx.font = 'bold 13px "Calisto MT", Georgia, "Times New Roman", serif';
    ctx.fillText('SENGONAGUNG PURWOSARI PASURUAN', kopCenterX, 100);

    // Line 5: NSS & NPSN
    ctx.font = 'bold 10px "Britannic Bold", "Arial Narrow", Arial, sans-serif';
    ctx.fillText(
      `NSS : 20.2.05.19.08.135             NPSN : ${payload.npsnSekolah || '20570884'}`,
      kopCenterX,
      113
    );

    // Line 6: Website & Email
    ctx.font = 'bold 12px Calibri, Arial, sans-serif';
    const webPart = `${payload.websiteSekolah || 'www.smpbhinnekatunggalika.sch.id'} email : `;
    const emailPart = payload.emailSekolah || 'smpbhinnekatunggalika@gmail.com';
    const fullWebEmail = webPart + emailPart;
    ctx.fillText(fullWebEmail, kopCenterX, 127);

    const fullW = ctx.measureText(fullWebEmail).width;
    const emailW = ctx.measureText(emailPart).width;
    const emailStartX = kopCenterX + fullW / 2 - emailW;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(emailStartX, 129);
    ctx.lineTo(emailStartX + emailW, 129);
    ctx.stroke();

    // Line 7: Address Bar
    const barLeft = 30;
    const barRight = PT_W - 30;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(barLeft, 138);
    ctx.lineTo(barRight, 138);
    ctx.moveTo(barLeft, 154);
    ctx.lineTo(barRight, 154);
    ctx.stroke();

    ctx.font = 'bold 10px Candara, Calibri, Arial, sans-serif';
    ctx.fillText(
      'Jl. Pesantren Ngalah No. 16 Sengonagung Purwosari 67162 Pasuruan Telp (0343) 613272 Fax (0343) 614405',
      PT_W / 2,
      149
    );
  };

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
  let currentPage = createPageCanvas();
  pages.push(currentPage);
  let ctx = currentPage.ctx;

  drawKopSurat(ctx);

  // ============================================================================
  // JUDUL SURAT & PEMBUKA
  // ============================================================================
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  let y = 186;
  ctx.font = 'bold 11px Tahoma, Geneva, sans-serif';
  ctx.textAlign = 'center';
  const titleText = 'SURAT KETERANGAN';
  ctx.fillText(titleText, PT_W / 2, y);
  const titleW = ctx.measureText(titleText).width;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(PT_W / 2 - titleW / 2, y + 2);
  ctx.lineTo(PT_W / 2 + titleW / 2, y + 2);
  ctx.stroke();

  y += 16;
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.fillText(`Nomor : ${payload.nomorSurat}`, PT_W / 2, y);

  const marginLeft = 40;
  const marginRight = PT_W - 40;
  const contentWidth = marginRight - marginLeft;
  const lineStep = 16.5;

  y += 38;
  ctx.textAlign = 'left';
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.fillText('Yang Bertanda tangan di bawah ini :', marginLeft, y);

  const labelX = marginLeft + 14;
  const colonX = marginLeft + 108;
  const valX = marginLeft + 116;

  y += lineStep;
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.fillText('Nama', labelX, y);
  ctx.fillText(':', colonX, y);
  ctx.font = 'bold 11px Tahoma, Geneva, sans-serif';
  ctx.fillText(payload.namaPenandatangan || "Drs. MOH. MAS'UD, S.Pd, M.Pd", valX, y);

  y += lineStep;
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.fillText('Jabatan', labelX, y);
  ctx.fillText(':', colonX, y);
  ctx.fillText(payload.jabatanPenandatangan || 'Kepala SMP Bhinneka Tunggal Ika', valX, y);

  y += lineStep;
  ctx.fillText('Alamat Sekolah', labelX, y);
  ctx.fillText(':', colonX, y);
  ctx.fillText(
    payload.alamatSekolah || 'Jl. Pesantren Ngalah No.16 Sengonagung Purwosari Pasuruan',
    valX,
    y
  );

  y += lineStep * 1.85;
  ctx.fillText('Bahwa nama yang tertera dibawah ini:', marginLeft, y);

  // ============================================================================
  // TABEL SISWA
  // ============================================================================
  y += 18;
  const tableLeft = 44;
  const colWidths = [30, 174, 28, 78, 166, 48]; // sum = 524pt (tableRight = 568)
  const colX: number[] = [];
  let accX = tableLeft;
  for (const w of colWidths) {
    colX.push(accX);
    accX += w;
  }
  const tableWidth = accX - tableLeft;
  const headerH = 21;

  const drawTableHeader = (c: CanvasRenderingContext2D, topY: number) => {
    c.fillStyle = '#D9E1F2';
    c.fillRect(tableLeft, topY, tableWidth, headerH);
    c.strokeStyle = '#000000';
    c.lineWidth = 0.8;
    c.strokeRect(tableLeft, topY, tableWidth, headerH);

    for (let i = 1; i < colX.length; i++) {
      c.beginPath();
      c.moveTo(colX[i], topY);
      c.lineTo(colX[i], topY + headerH);
      c.stroke();
    }

    c.fillStyle = '#000000';
    c.font = 'bold 10.5px Tahoma, Geneva, sans-serif';
    c.textAlign = 'center';
    const headers = [
      'NO',
      'NAMA LENGKAP SISWA',
      'JK',
      'NISN',
      'Tempat, Tanggal Lahir',
      'KELAS'
    ];
    headers.forEach((hText, i) => {
      c.fillText(hText, colX[i] + colWidths[i] / 2, topY + 14.5);
    });
  };

  drawTableHeader(ctx, y);
  y += headerH;

  const rows =
    payload.students.length > 0
      ? payload.students
      : [
          {
            namaLengkap: '-',
            jenisKelamin: '-',
            nisn: '-',
            tempatTanggalLahir: '-',
            kelas: '-'
          }
        ];

  rows.forEach((row, index) => {
    ctx.font = '10.5px Tahoma, Geneva, sans-serif';
    const nameLines = wrapCanvasText(ctx, row.namaLengkap || '-', colWidths[1] - 12);
    const ttlLines = wrapCanvasText(ctx, row.tempatTanggalLahir || '-', colWidths[4] - 10);
    const maxLines = Math.max(1, nameLines.length, ttlLines.length);
    const rowH = Math.max(21, maxLines * 14 + 7);

    // Check page break before drawing row
    if (y + rowH > PT_H - 72) {
      currentPage = createPageCanvas();
      pages.push(currentPage);
      ctx = currentPage.ctx;
      drawKopSurat(ctx);
      y = 176;
      drawTableHeader(ctx, y);
      y += headerH;
    }

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(tableLeft, y, tableWidth, rowH);

    for (let i = 1; i < colX.length; i++) {
      ctx.beginPath();
      ctx.moveTo(colX[i], y);
      ctx.lineTo(colX[i], y + rowH);
      ctx.stroke();
    }

    ctx.fillStyle = '#000000';
    ctx.font = '10.5px Tahoma, Geneva, sans-serif';
    const baseTextY = y + 14.5;

    // Col 0: NO
    ctx.textAlign = 'center';
    ctx.fillText(String(index + 1), colX[0] + colWidths[0] / 2, baseTextY);

    // Col 1: NAMA LENGKAP SISWA (left-aligned with 6pt padding)
    ctx.textAlign = 'left';
    nameLines.forEach((ln, lIdx) => {
      ctx.fillText(ln, colX[1] + 6, baseTextY + lIdx * 13.5);
    });

    // Col 2: JK
    ctx.textAlign = 'center';
    ctx.fillText(row.jenisKelamin || '-', colX[2] + colWidths[2] / 2, baseTextY);

    // Col 3: NISN
    ctx.fillText(row.nisn || '-', colX[3] + colWidths[3] / 2, baseTextY);

    // Col 4: Tempat, Tanggal Lahir (left-aligned with 6pt padding)
    ctx.textAlign = 'left';
    ttlLines.forEach((ln, lIdx) => {
      ctx.fillText(ln, colX[4] + 6, baseTextY + lIdx * 13.5);
    });

    // Col 5: KELAS
    ctx.textAlign = 'center';
    ctx.fillText(row.kelas || '-', colX[5] + colWidths[5] / 2, baseTextY);

    y += rowH;
  });

  // ============================================================================
  // PENUTUP & TANDA TANGAN
  // ============================================================================
  // Ensure there is enough vertical room for closing paragraphs + signature (~210pt)
  if (y + 215 > PT_H - 45) {
    currentPage = createPageCanvas();
    pages.push(currentPage);
    ctx = currentPage.ctx;
    drawKopSurat(ctx);
    y = 185;
  } else {
    y += 34;
  }

  ctx.fillStyle = '#000000';
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.textAlign = 'left';

  const para1 = `Adalah benar-benar murid SMP Bhinneka Tunggal Ika Tahun ajaran ${
    payload.tahunAjaran || '2026/2027'
  }, dan masih aktif sampai sekarang.`;
  const para1Lines = wrapCanvasText(ctx, para1, contentWidth);
  para1Lines.forEach((ln, idx) => {
    ctx.fillText(ln, marginLeft, y + idx * lineStep);
  });
  y += para1Lines.length * lineStep + lineStep;

  const para2 =
    'Demikian surat Keterangan ini dibuat untuk digunakan sebaik-baiknya, atas perhatian dan kerjasamanya disampaikan terima kasih.';
  const para2Lines = wrapCanvasText(ctx, para2, contentWidth);
  para2Lines.forEach((ln, idx) => {
    ctx.fillText(ln, marginLeft, y + idx * lineStep);
  });
  y += para2Lines.length * lineStep + lineStep * 1.8;

  // Signature block (right side)
  const sigX = 362;
  ctx.font = '11px Tahoma, Geneva, sans-serif';
  ctx.fillText(payload.kotaTanggalSurat || 'Purwosari, 06 Desember 2026', sigX, y);
  y += lineStep;
  ctx.fillText('Mengetahui,', sigX, y);
  y += lineStep;
  ctx.fillText(payload.jabatanPenandatangan || 'Kepala SMP Bhinneka Tunggal Ika', sigX, y);

  y += 68;
  const signerName = payload.namaPenandatangan || "Drs. MOH. MAS'UD, S.Pd, M.Pd";
  ctx.font = 'bold 11px Tahoma, Geneva, sans-serif';
  ctx.fillText(signerName, sigX, y);
  const signerW = ctx.measureText(signerName).width;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(sigX, y + 2);
  ctx.lineTo(sigX + signerW, y + 2);
  ctx.stroke();

  // Assemble F4 PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [215.9, 330.2]
  });

  const pageImages: string[] = [];
  pages.forEach((p, idx) => {
    if (idx > 0) {
      pdf.addPage([215.9, 330.2], 'portrait');
    }
    const imgData = p.canvas.toDataURL('image/jpeg', 0.96);
    pageImages.push(imgData);
    pdf.addImage(imgData, 'JPEG', 0, 0, 215.9, 330.2);
  });

  const nomorPrefix = (payload.nomorSurat.split('/')[0] || '240')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '');
  const firstStudentName =
    payload.students.length === 1
      ? payload.students[0].namaLengkap.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_')
      : `${payload.students.length}_Siswa`;
  const pdfFileName = `${nomorPrefix}_Surat_Keterangan_Aktif_${firstStudentName}.pdf`;

  if (mode === 'save') {
    pdf.save(pdfFileName);
    return;
  }

  try {
    const existingIframe = document.getElementById('sipds-f4-print-iframe');
    if (existingIframe) existingIframe.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'sipds-f4-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const docWin = iframe.contentWindow;
    const docDom = iframe.contentDocument || docWin?.document;
    if (docDom && docWin) {
      docDom.open();
      docDom.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${pdfFileName}</title>
  <style>
    @page {
      size: 215.9mm 330.2mm;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
    }
    .page-img {
      width: 215.9mm;
      height: 330.2mm;
      display: block;
      page-break-after: always;
    }
  </style>
</head>
<body>
  ${pageImages.map(src => `<img class="page-img" src="${src}" />`).join('\n  ')}
</body>
</html>`);
      docDom.close();

      setTimeout(() => {
        try {
          docWin.focus();
          docWin.print();
        } catch {
          pdf.save(pdfFileName);
        }
      }, 350);
    } else {
      pdf.save(pdfFileName);
    }
  } catch {
    pdf.save(pdfFileName);
  }
}


