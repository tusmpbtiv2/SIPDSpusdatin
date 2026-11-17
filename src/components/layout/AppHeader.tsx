import React, { useEffect } from 'react';
import { SchoolProfile } from '../../types';
import {
  Menu,
  ChevronRight,
  Search,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  CheckSquare
} from 'lucide-react';

export interface AppHeaderProps {
  currentMenuLabel: string;
  isSidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  onOpenMobileMenu: () => void;
  onOpenGlobalSearch: () => void;
  onSelectMenu?: (menuId: string) => void;
  pendingVerificationCount?: number;
  profile: SchoolProfile;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentMenuLabel,
  isSidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileMenu,
  onOpenGlobalSearch,
  onSelectMenu,
  pendingVerificationCount = 0,
  profile
}) => {
  // Support Ctrl+K / Cmd+K shortcut to open Global Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenGlobalSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenGlobalSearch]);

  return (
    <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 sticky top-0 z-30 flex items-center justify-between px-3 sm:px-6 shadow-[0_1px_2px_0_rgba(11,31,58,0.03)]">
      {/* Left Zone: Mobile/Collapse Toggle + Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#172B4D] hover:bg-[#EAF2FF] transition-colors cursor-pointer"
          aria-label="Buka navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebarCollapse}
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
            SIPDS Admin
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:inline shrink-0" />
          <span className="text-[#172B4D] font-bold text-sm truncate">
            {currentMenuLabel}
          </span>
        </div>
      </div>

      {/* Right Zone: Global Search + Pending Verification Shortcut + School Info */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenGlobalSearch}
          className="min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F7FB] hover:bg-[#EAF2FF] text-[#172B4D] hover:text-[#155EEF] border border-slate-200/90 hover:border-[#155EEF]/30 text-xs font-semibold transition-all duration-150 cursor-pointer"
          title="Cari siswa aktif, alumni, atau mutasi lintas angkatan (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-[#155EEF]" />
          <span className="hidden md:inline whitespace-nowrap">
            Pencarian Global Lintas Angkatan
          </span>
          <span className="md:hidden whitespace-nowrap">Cari Siswa</span>
          <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#64748B] bg-white border border-slate-200 rounded-md">
            Ctrl K
          </kbd>
        </button>

        {pendingVerificationCount > 0 && onSelectMenu && (
          <button
            type="button"
            onClick={() => onSelectMenu('verifikasi-perubahan')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFFBEB] hover:bg-amber-100/80 text-[#0B1F3A] border border-[#E5AE36]/50 text-xs font-semibold transition-colors cursor-pointer"
            title="Lihat pengajuan perubahan biodata yang menunggu verifikasi"
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#D97706]" />
            <span className="tabular-nums font-bold">{pendingVerificationCount}</span>
            <span className="hidden xl:inline">Verifikasi</span>
          </button>
        )}

        <div className="hidden sm:flex flex-col text-right">
          <span className="text-xs font-bold text-[#172B4D] leading-tight">
            {profile.nama_sekolah}
          </span>
          <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
            TP {profile.tahun_ajaran} ·{' '}
            {new Date().toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })}
          </span>
        </div>

        {profile.website && (
          <>
            <div className="h-6 w-px bg-slate-200 hidden xl:block" />
            <a
              href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
              target="_blank"
              rel="noreferrer"
              className="hidden xl:inline-flex items-center gap-1 text-xs text-[#155EEF] hover:text-[#0E4BCE] font-semibold transition-colors whitespace-nowrap"
            >
              <span>Portal Sekolah</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </>
        )}
      </div>
    </header>
  );
};
