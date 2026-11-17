import React, { useState } from 'react';
import { SchoolLogo } from '../components/common/SchoolLogo';
import { useSchoolProfile } from '../services/schoolService';
import { useAuth } from '../hooks/useAuth';
import {
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ChevronDown,
  LogIn,
  UserPlus,
  CheckCircle2,
  MapPin,
  Phone,
  Mail
} from 'lucide-react';

export type LoginUserType = 'admin' | 'parent';

export interface LandingPageProps {
  initialUserType?: LoginUserType;
  onSelectAdminLogin?: () => void;
  onSelectParentLogin?: () => void;
  onSelectPendaftaranBaru: () => void;
  onAdminLoginSuccess?: () => void;
  onParentLoginSuccess?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  initialUserType = 'admin',
  onSelectPendaftaranBaru,
  onAdminLoginSuccess,
  onParentLoginSuccess
}) => {
  const { profile: schoolProfile } = useSchoolProfile();
  const { loginAdmin, loginParent, isLoading } = useAuth();

  const [userType, setUserType] = useState<LoginUserType>(initialUserType);
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleUserTypeChange = (nextType: LoginUserType) => {
    setUserType(nextType);
    setError(null);
    if (nextType === 'parent') {
      // Sanitize to max 10 digits if switching to parent
      setUsername(prev => prev.replace(/\D/g, '').slice(0, 10));
    }
  };

  const handleUsernameChange = (val: string) => {
    setError(null);
    if (userType === 'parent') {
      setUsername(val.replace(/\D/g, '').slice(0, 10));
    } else {
      setUsername(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (userType === 'admin') {
      const cleanId = username.trim();
      if (!cleanId) {
        setError('Username Admin wajib diisi.');
        return;
      }
      if (!password) {
        setError('Password wajib diisi.');
        return;
      }

      try {
        await loginAdmin(cleanId, password);
        onAdminLoginSuccess?.();
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'Username Admin atau Password salah, atau akun tidak aktif.'
        );
      }
    } else {
      const cleanNisn = username.trim().replace(/\D/g, '');
      if (cleanNisn.length !== 10) {
        setError('NISN wajib terdiri dari tepat 10 digit angka.');
        return;
      }
      if (!password) {
        setError('Password akun orang tua wajib diisi.');
        return;
      }

      try {
        await loginParent(cleanNisn, password);
        onParentLoginSuccess?.();
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'NISN atau Password tidak sesuai. Pastikan menggunakan 10 digit NISN dan password yang terdaftar.'
        );
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#172B4D] flex flex-col justify-between">
      {/* Minimalist Top Bar following Top Bar Contract */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <SchoolLogo size={38} showText={false} />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#0B1F3A] whitespace-nowrap truncate">
              {schoolProfile.nama_sekolah || 'SMP BHINNEKA TUNGGAL IKA'}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#64748B]">
            <span className="whitespace-nowrap shrink-0">
              NPSN: <strong className="font-mono tabular-nums text-[#172B4D]">{schoolProfile.npsn}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0 text-[#172B4D] font-semibold">
              {schoolProfile.status_akreditasi}
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">
              TP {schoolProfile.tahun_ajaran} ({schoolProfile.semester_aktif})
            </span>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSelectPendaftaranBaru}
              className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-[#EAF2FF] hover:bg-blue-100 border border-[#155EEF]/20 rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#155EEF]" />
              <span>Pendaftaran Murid Baru</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Unified Login Workspace */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10 lg:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200/90 shadow-[0_12px_36px_-8px_rgba(11,31,58,0.08)] overflow-hidden">
          {/* Left Institutional Identity Column (Desktop & Tablet Highlight) */}
          <div className="lg:col-span-5 bg-[#0B1F3A] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="bg-white/95 p-2 rounded-xl shadow-xs shrink-0">
                  <SchoolLogo size={52} showText={false} />
                </div>
                <div>
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#E5AE36]">
                    Portal Resmi Kesiswaan
                  </div>
                  <div className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-snug mt-0.5">
                    SMP BHINNEKA TUNGGAL IKA
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <h1 className="text-lg sm:text-xl font-bold text-white leading-snug">
                  SISTEM INFORMASI PENGELOLAAN DATA SISWA (SIPDS)
                </h1>
                <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                  Layanan terintegrasi manajemen Buku Induk Siswa 59 kolom, mutasi masuk &amp; keluar, validasi data orang tua, dan pelaporan dokumen standar F4.
                </p>
              </div>

              <div className="space-y-3 pt-2 text-xs text-slate-200">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E5AE36] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white">Akses Admin &amp; Operator:</span>{' '}
                    <span className="text-slate-300">
                      Pengelolaan penuh data induk, statistik bulanan, mutasi, serta cetak surat resmi.
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E5AE36] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white">Akses Orang Tua / Wali:</span>{' '}
                    <span className="text-slate-300">
                      Login menggunakan 10 digit NISN siswa untuk konfirmasi data, cetak biodata F4, dan pengajuan perbaikan data.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-white/10 space-y-2 text-[11px] text-slate-300">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E5AE36] shrink-0" />
                <span className="truncate">{schoolProfile.alamat}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#E5AE36]" />
                  <span>{schoolProfile.telepon}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#E5AE36]" />
                  <span>{schoolProfile.email_resmi}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Unified Login Form Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-white">
            {/* School Identity Header Inside Login Form */}
            <div className="flex flex-col items-center text-center mb-6">
              <div className="mb-3">
                <SchoolLogo size={64} showText={false} />
              </div>
              <div className="text-xs font-extrabold tracking-wide uppercase text-[#0B1F3A]">
                SMP BHINNEKA TUNGGAL IKA
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-[#155EEF] tracking-tight mt-0.5">
                SISTEM INFORMASI PENGELOLAAN DATA SISWA (SIPDS)
              </h2>
              <div className="mt-3">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#172B4D] tracking-tight">
                  Selamat Datang
                </h3>
                <p className="text-xs text-[#64748B] mt-1">
                  Silakan pilih jenis pengguna dan masukkan kredensial akun Anda untuk melanjutkan.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 5. Dropdown Pilihan Jenis Pengguna */}
              <div>
                <label
                  htmlFor="sipds-user-type"
                  className="block text-xs font-bold text-[#172B4D] mb-1.5"
                >
                  Jenis Pengguna
                </label>
                <div className="relative">
                  <select
                    id="sipds-user-type"
                    value={userType}
                    onChange={e => handleUserTypeChange(e.target.value as LoginUserType)}
                    className="w-full min-h-[46px] pl-3.5 pr-10 py-2.5 bg-[#F5F7FB] hover:bg-slate-100/80 focus:bg-white border border-slate-300 rounded-xl text-sm font-semibold text-[#172B4D] appearance-none focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF] transition-colors cursor-pointer"
                  >
                    <option value="admin">Admin</option>
                    <option value="parent">Orang Tua</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 6. Input Username (Dinamis berdasarkan Jenis Pengguna) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="sipds-username"
                    className="block text-xs font-bold text-[#172B4D]"
                  >
                    {userType === 'admin' ? 'Username Admin' : 'NISN'}
                  </label>
                  {userType === 'parent' && (
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      {username.length}/10 digit
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="sipds-username"
                    type="text"
                    inputMode={userType === 'parent' ? 'numeric' : 'text'}
                    autoComplete={userType === 'admin' ? 'username' : 'off'}
                    required
                    maxLength={userType === 'parent' ? 10 : 120}
                    value={username}
                    onChange={e => handleUsernameChange(e.target.value)}
                    placeholder={
                      userType === 'admin'
                        ? 'Masukkan Username Admin atau Email'
                        : 'Masukkan 10 digit NISN siswa'
                    }
                    className={`w-full min-h-[46px] pl-10 pr-3.5 py-2.5 bg-[#F5F7FB] focus:bg-white border border-slate-300 rounded-xl text-sm text-[#172B4D] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF] transition-colors ${
                      userType === 'parent' ? 'font-mono tabular-nums tracking-wide' : ''
                    }`}
                  />
                </div>
                {userType === 'parent' && (
                  <p className="text-[11px] text-[#64748B] mt-1">
                    Gunakan 10 digit Nomor Induk Siswa Nasional (NISN) putra/putri Anda.
                  </p>
                )}
              </div>

              {/* 7 & 8. Input Password + Tombol Tampil/Sembunyikan Password */}
              <div>
                <label
                  htmlFor="sipds-password"
                  className="block text-xs font-bold text-[#172B4D] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="sipds-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={e => {
                      setError(null);
                      setPassword(e.target.value);
                    }}
                    placeholder={
                      userType === 'admin'
                        ? 'Masukkan password akun Admin'
                        : 'Masukkan password (default: dd-mm-yyyy tanggal lahir)'
                    }
                    className="w-full min-h-[46px] pl-10 pr-12 py-2.5 bg-[#F5F7FB] focus:bg-white border border-slate-300 rounded-xl text-sm text-[#172B4D] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    className="min-w-[44px] min-h-[44px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#64748B] hover:text-[#172B4D] rounded-lg transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* 9. Tombol Masuk */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[48px] py-3 px-5 bg-[#155EEF] hover:bg-[#0E4BCE] active:bg-[#0B3FAA] text-white font-bold text-sm rounded-xl shadow-[0_4px_14px_0_rgba(21,94,239,0.28)] hover:shadow-[0_6px_20px_rgba(21,94,239,0.34)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Memverifikasi Akses...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Masuk</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* 10. Informasi Keamanan Sistem */}
            <div className="mt-5 p-3.5 rounded-xl bg-[#EAF2FF]/75 border border-[#155EEF]/15 flex items-start gap-2.5 text-xs text-[#172B4D]">
              <ShieldCheck className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-bold text-[#0B1F3A]">Keamanan Sistem Terproteksi:</span>{' '}
                <span className="text-[#64748B]">
                  Autentikasi dan otorisasi hak akses diverifikasi secara ketat melalui Supabase Auth &amp; Row Level Security (RLS) sesuai peran pengguna.
                </span>
              </div>
            </div>

            {/* Akses Formulir Pendaftaran Murid Baru */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
              <span className="text-[#64748B]">Calon peserta didik baru TP {schoolProfile.tahun_ajaran}?</span>
              <button
                type="button"
                onClick={onSelectPendaftaranBaru}
                className="font-bold text-[#155EEF] hover:text-[#0B1F3A] flex items-center gap-1.5 transition-colors cursor-pointer py-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Buka Formulir Pendaftaran Murid Baru →</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-4 px-4 sm:px-6 text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            © {new Date().getFullYear()} <strong className="text-[#172B4D]">{schoolProfile.nama_sekolah}</strong> · Sistem Informasi Pengelolaan Data Siswa (SIPDS)
          </div>
          <div className="font-mono tabular-nums text-[11px]">
            NPSN: {schoolProfile.npsn} · Semester {schoolProfile.semester_aktif} {schoolProfile.tahun_ajaran}
          </div>
        </div>
      </footer>
    </div>
  );
};
