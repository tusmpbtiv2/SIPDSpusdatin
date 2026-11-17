import React, { useState } from 'react';
import { SchoolLogo } from '../common/SchoolLogo';
import { PARENT_MENUS } from '../../config/school';
import { useSchoolProfile } from '../../services/schoolService';
import { useAuth } from '../../hooks/useAuth';
import { Siswa } from '../../types';
import { PageContainer } from '../common/PageContainer';
import {
  LayoutDashboard,
  User,
  Edit3,
  Clock,
  FileText,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  GraduationCap,
  ClipboardCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight
} from 'lucide-react';

interface ParentLayoutProps {
  currentMenu: string;
  onSelectMenu: (menuId: string) => void;
  student: Siswa | null;
  children: React.ReactNode;
}

export const ParentLayout: React.FC<ParentLayoutProps> = ({
  currentMenu,
  onSelectMenu,
  student,
  children
}) => {
  const { parentUser, logout } = useAuth();
  const { profile } = useSchoolProfile();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sipds_parent_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('sipds_parent_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'LayoutDashboard':
        return <LayoutDashboard className="w-4 h-4 shrink-0" />;
      case 'ClipboardCheck':
        return <ClipboardCheck className="w-4 h-4 shrink-0" />;
      case 'User':
        return <User className="w-4 h-4 shrink-0" />;
      case 'Edit3':
        return <Edit3 className="w-4 h-4 shrink-0" />;
      case 'Clock':
        return <Clock className="w-4 h-4 shrink-0" />;
      case 'FileText':
        return <FileText className="w-4 h-4 shrink-0" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-4 h-4 shrink-0" />;
      default:
        return <User className="w-4 h-4 shrink-0" />;
    }
  };

  const currentMenuObj = PARENT_MENUS.find(m => m.id === currentMenu);

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] text-[#172B4D]">
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B1F3A]/65 backdrop-blur-xs lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Left Navy Sidebar (#0B1F3A) - Unified with Admin Design Language */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-[#0B1F3A] text-slate-200 flex flex-col border-r border-[#1E3E6D] shadow-xl transition-all duration-200 lg:translate-x-0 ${
          isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } w-72 sm:w-64 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Top School Logo & Name */}
        <div
          className={`h-16 px-4 border-b border-[#1E3E6D]/80 flex items-center shrink-0 ${
            isSidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white/95 p-1 rounded-lg shrink-0">
              <SchoolLogo size={32} showText={false} />
            </div>
            <div className={`flex flex-col min-w-0 ${isSidebarCollapsed ? 'lg:hidden' : ''}`}>
              <span className="font-extrabold text-white text-xs tracking-tight truncate">
                {profile.nama_sekolah || 'SMP BHINNEKA TUNGGAL IKA'}
              </span>
              <span className="text-[10px] text-[#E5AE36] font-semibold tracking-wide truncate">
                PORTAL ORANG TUA SISWA
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Tutup navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Menus */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
          <div
            className={`px-3 pb-1 text-[10px] font-semibold text-slate-400 tracking-wide ${
              isSidebarCollapsed ? 'lg:hidden' : ''
            }`}
          >
            Menu Layanan Orang Tua
          </div>

          {PARENT_MENUS.map(item => {
            const isActive = currentMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isSidebarCollapsed ? item.label : undefined}
                onClick={() => {
                  onSelectMenu(item.id);
                  setIsMobileOpen(false);
                }}
                className={`w-full min-h-[44px] lg:min-h-[42px] flex items-center ${
                  isSidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
                } px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#155EEF] text-white shadow-[0_4px_12px_rgba(21,94,239,0.35)]'
                    : 'text-slate-300 hover:bg-[#132F54] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderIcon(item.icon)}
                  <span className={`whitespace-nowrap truncate ${isSidebarCollapsed ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Student Profile, Collapse Toggle & Logout */}
        <div className="p-3 border-t border-[#1E3E6D]/80 bg-[#08172C] space-y-2.5 shrink-0">
          <div
            className={`px-2.5 py-2.5 rounded-xl bg-[#132F54]/80 border border-[#1E3E6D] flex items-center gap-2.5 ${
              isSidebarCollapsed ? 'lg:justify-center' : ''
            }`}
            title={
              isSidebarCollapsed
                ? `${student?.nama_lengkap || 'Siswa'} (NISN: ${student?.nisn || parentUser?.nisn})`
                : undefined
            }
          >
            <div className="w-8 h-8 rounded-lg bg-[#155EEF]/25 border border-[#155EEF]/40 flex items-center justify-center text-[#EAF2FF] shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className={`min-w-0 flex-1 ${isSidebarCollapsed ? 'lg:hidden' : ''}`}>
              <div className="text-xs font-bold text-white truncate">
                {student?.nama_lengkap || 'Siswa Terdaftar'}
              </div>
              <div className="text-[11px] text-[#E5AE36] font-mono tabular-nums truncate">
                NISN: {student?.nisn || parentUser?.nisn} · Kelas {student?.rombel || '-'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={logout}
              title={isSidebarCollapsed ? 'Keluar Akun' : undefined}
              className={`flex-1 min-h-[44px] lg:min-h-[38px] flex items-center ${
                isSidebarCollapsed ? 'lg:justify-center' : ''
              } gap-2 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 rounded-xl transition-colors cursor-pointer`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className={isSidebarCollapsed ? 'lg:hidden' : ''}>Keluar Akun</span>
            </button>

            <button
              type="button"
              onClick={toggleSidebarCollapse}
              className="hidden lg:inline-flex items-center justify-center p-2 text-slate-400 hover:text-white hover:bg-[#132F54] rounded-xl transition-colors shrink-0 cursor-pointer"
              title={isSidebarCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
              aria-label={isSidebarCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top Header */}
        <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 sticky top-0 z-30 flex items-center justify-between px-3 sm:px-6 shadow-[0_1px_2px_0_rgba(11,31,58,0.03)]">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#172B4D] hover:bg-[#EAF2FF] transition-colors cursor-pointer"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={toggleSidebarCollapse}
              className="hidden lg:inline-flex p-2 rounded-xl text-[#64748B] hover:text-[#172B4D] hover:bg-slate-100 transition-colors cursor-pointer"
              title={isSidebarCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
              aria-label="Ubah ukuran sidebar"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="text-[#64748B] font-medium hidden sm:inline whitespace-nowrap">
                Portal Orang Tua
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:inline shrink-0" />
              <span className="text-[#172B4D] font-bold text-sm truncate">
                {currentMenuObj?.label || 'Beranda'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#EAF2FF]/70 border border-[#155EEF]/15">
              <GraduationCap className="w-4 h-4 text-[#155EEF] shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-[#172B4D] leading-tight">
                  {student?.nama_lengkap || 'Siswa Terdaftar'}
                </div>
                <div className="text-[10px] text-[#64748B] font-mono tabular-nums">
                  NISN: {student?.nisn || parentUser?.nisn} · Kelas {student?.rombel || '-'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectMenu('konfirmasi-data-parent')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BCE] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Konfirmasi Data</span>
              <span className="sm:hidden">Konfirmasi</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-7 pb-24 lg:pb-8">
          <PageContainer>{children}</PageContainer>
        </main>

        {/* Mobile Bottom Navigation Bar (48px Touch Targets) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-slate-200/90 shadow-lg flex items-center justify-around py-1 px-1">
          <button
            type="button"
            onClick={() => onSelectMenu('parent-dashboard')}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
              currentMenu === 'parent-dashboard' ? 'text-[#155EEF] bg-[#EAF2FF]/60' : 'text-[#64748B]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 mb-0.5" />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMenu('konfirmasi-data-parent')}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
              currentMenu === 'konfirmasi-data-parent' ? 'text-[#155EEF] bg-[#EAF2FF]/60' : 'text-[#64748B]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 mb-0.5" />
            <span>Konfirmasi</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMenu('biodata-anak')}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
              currentMenu === 'biodata-anak' ? 'text-[#155EEF] bg-[#EAF2FF]/60' : 'text-[#64748B]'
            }`}
          >
            <User className="w-4 h-4 mb-0.5" />
            <span>Biodata</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMenu('perbaiki-biodata')}
            className={`min-h-[48px] flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
              currentMenu === 'perbaiki-biodata' ? 'text-[#155EEF] bg-[#EAF2FF]/60' : 'text-[#64748B]'
            }`}
          >
            <Edit3 className="w-4 h-4 mb-0.5" />
            <span>Perbaiki</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="min-h-[48px] flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl text-[10px] font-bold text-[#172B4D] cursor-pointer"
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>Menu Lain</span>
          </button>
        </nav>

        {/* Desktop Footer */}
        <footer className="hidden lg:block mt-auto bg-white border-t border-slate-200/80 py-3.5 text-xs text-[#64748B]">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between gap-2">
            <span>
              <strong className="text-[#172B4D]">{profile.nama_sekolah}</strong> · {profile.status_akreditasi}
            </span>
            <span className="font-mono tabular-nums text-[11px]">
              NPSN: {profile.npsn} · Layanan Informasi TU: {profile.telepon}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};
