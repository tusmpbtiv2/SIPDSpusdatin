import React from 'react';
import { SchoolLogo } from '../common/SchoolLogo';
import { ADMIN_MENUS, canAccessMenu } from '../../config/school';
import { SchoolProfile, AdminRole, AdminUser } from '../../types';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  UserPlus,
  UserMinus,
  BarChart3,
  UploadCloud,
  DownloadCloud,
  KeyRound,
  Sliders,
  History,
  LogOut,
  X,
  Shield,
  ChevronRight,
  CalendarRange,
  Layers,
  BookOpen,
  ArrowUpCircle,
  GraduationCap,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardCheck,
  FileText
} from 'lucide-react';

export interface AppSidebarProps {
  currentMenu: string;
  onSelectMenu: (menuId: string) => void;
  pendingVerificationCount?: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  adminUser: AdminUser | null;
  role: AdminRole | null;
  profile: SchoolProfile;
  onLogout: () => void;
}

const MENU_GROUPS: { title: string; ids: string[] }[] = [
  {
    title: 'Ikhtisar & Analitik',
    ids: ['dashboard', 'statistik']
  },
  {
    title: 'Akademik & Buku Induk',
    ids: [
      'data-siswa',
      'surat-keterangan-aktif',
      'tahun-pelajaran',
      'angkatan',
      'riwayat-kelas',
      'proses-akhir-tahun',
      'arsip-alumni'
    ]
  },
  {
    title: 'Mutasi & Validasi Data',
    ids: ['konfirmasi-data', 'verifikasi-perubahan', 'mutasi-masuk', 'mutasi-keluar']
  },
  {
    title: 'Data, Pengguna & Sistem',
    ids: [
      'import-excel',
      'export-excel',
      'backup-database',
      'akun-orang-tua',
      'audit-log',
      'pengaturan'
    ]
  }
];

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentMenu,
  onSelectMenu,
  pendingVerificationCount = 0,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  adminUser,
  role,
  profile,
  onLogout
}) => {
  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'LayoutDashboard':
        return <LayoutDashboard className="w-4 h-4 shrink-0" />;
      case 'Users':
        return <Users className="w-4 h-4 shrink-0" />;
      case 'FileText':
        return <FileText className="w-4 h-4 shrink-0" />;
      case 'CalendarRange':
        return <CalendarRange className="w-4 h-4 shrink-0" />;
      case 'Layers':
        return <Layers className="w-4 h-4 shrink-0" />;
      case 'BookOpen':
        return <BookOpen className="w-4 h-4 shrink-0" />;
      case 'ArrowUpCircle':
        return <ArrowUpCircle className="w-4 h-4 shrink-0" />;
      case 'GraduationCap':
        return <GraduationCap className="w-4 h-4 shrink-0" />;
      case 'Database':
      case 'DatabaseBackup':
        return <Database className="w-4 h-4 shrink-0" />;
      case 'CheckSquare':
        return <CheckSquare className="w-4 h-4 shrink-0" />;
      case 'ClipboardCheck':
        return <ClipboardCheck className="w-4 h-4 shrink-0" />;
      case 'UserPlus':
        return <UserPlus className="w-4 h-4 shrink-0" />;
      case 'UserMinus':
        return <UserMinus className="w-4 h-4 shrink-0" />;
      case 'BarChart3':
        return <BarChart3 className="w-4 h-4 shrink-0" />;
      case 'UploadCloud':
        return <UploadCloud className="w-4 h-4 shrink-0" />;
      case 'DownloadCloud':
        return <DownloadCloud className="w-4 h-4 shrink-0" />;
      case 'KeyRound':
        return <KeyRound className="w-4 h-4 shrink-0" />;
      case 'Sliders':
        return <Sliders className="w-4 h-4 shrink-0" />;
      case 'History':
        return <History className="w-4 h-4 shrink-0" />;
      default:
        return <ChevronRight className="w-4 h-4 shrink-0" />;
    }
  };

  const getRoleLabel = (r: AdminRole | null) => {
    switch (r) {
      case 'super_admin':
        return 'Super Admin (TU)';
      case 'admin':
        return 'Administrator';
      case 'operator':
        return 'Operator Data';
      case 'viewer':
        return 'Viewer (Pengawas)';
      default:
        return 'Admin';
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B1F3A]/65 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Left Navy Sidebar (#0B1F3A) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-[#0B1F3A] text-slate-200 flex flex-col border-r border-[#1E3E6D] shadow-xl transition-all duration-200 lg:translate-x-0 ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } w-72 sm:w-64 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Top School Logo & Name */}
        <div
          className={`h-16 px-4 border-b border-[#1E3E6D]/80 flex items-center shrink-0 ${
            isCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white/95 p-1 rounded-lg shrink-0">
              <SchoolLogo size={32} showText={false} />
            </div>
            <div className={`flex flex-col min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
              <span className="font-extrabold text-white text-xs tracking-tight truncate">
                {profile.nama_sekolah || 'SMP BHINNEKA TUNGGAL IKA'}
              </span>
              <span className="text-[10px] text-[#E5AE36] font-semibold tracking-wide truncate">
                SIPDS ADMIN PORTAL
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Tutup navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grouped Navigation Menus */}
        <div className="flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
          {MENU_GROUPS.map(group => {
            const visibleMenus = group.ids
              .map(id => ADMIN_MENUS.find(m => m.id === id))
              .filter(
                (m): m is (typeof ADMIN_MENUS)[number] =>
                  Boolean(m && role && canAccessMenu(role, m.id))
              );

            if (visibleMenus.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                <div
                  className={`px-3 pb-1 text-[10px] font-semibold text-slate-400 tracking-wide ${
                    isCollapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.title}
                </div>

                {visibleMenus.map(menu => {
                  const isActive = currentMenu === menu.id;
                  const showBadge =
                    menu.id === 'verifikasi-perubahan' && pendingVerificationCount > 0;

                  return (
                    <button
                      key={menu.id}
                      type="button"
                      title={isCollapsed ? menu.label : undefined}
                      onClick={() => {
                        onSelectMenu(menu.id);
                        onCloseMobile();
                      }}
                      className={`relative w-full min-h-[44px] lg:min-h-[40px] flex items-center ${
                        isCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
                      } px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#155EEF] text-white shadow-[0_4px_12px_rgba(21,94,239,0.35)]'
                          : 'text-slate-300 hover:bg-[#132F54] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderIcon(menu.icon)}
                        <span className={`whitespace-nowrap truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                          {menu.label}
                        </span>
                      </div>

                      {showBadge && (
                        <span
                          className={`px-1.5 py-0.5 bg-[#E5AE36] text-[#0B1F3A] font-bold text-[10px] rounded-md tabular-nums ${
                            isCollapsed ? 'lg:absolute lg:top-1 lg:right-1 lg:px-1 lg:py-0' : ''
                          }`}
                        >
                          {pendingVerificationCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Bottom User Profile, Collapse Toggle & Logout */}
        <div className="p-3 border-t border-[#1E3E6D]/80 bg-[#08172C] space-y-2.5 shrink-0">
          {/* User Profile at Bottom */}
          <div
            className={`px-2.5 py-2 rounded-xl bg-[#132F54]/80 border border-[#1E3E6D] flex items-center gap-2.5 ${
              isCollapsed ? 'lg:justify-center' : ''
            }`}
            title={
              isCollapsed
                ? `${adminUser?.nama_lengkap || 'Administrator'} (${getRoleLabel(role)})`
                : undefined
            }
          >
            <div className="w-8 h-8 rounded-lg bg-[#155EEF]/25 border border-[#155EEF]/40 flex items-center justify-center text-[#EAF2FF] shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className={`min-w-0 flex-1 ${isCollapsed ? 'lg:hidden' : ''}`}>
              <div className="text-xs font-bold text-white truncate">
                {adminUser?.nama_lengkap || 'Administrator'}
              </div>
              <div className="text-[11px] text-[#E5AE36] font-medium truncate">
                {getRoleLabel(role)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onLogout}
              title={isCollapsed ? 'Keluar Sistem' : undefined}
              className={`flex-1 min-h-[44px] lg:min-h-[38px] flex items-center ${
                isCollapsed ? 'lg:justify-center' : ''
              } gap-2 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 rounded-xl transition-colors cursor-pointer`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>Keluar Sistem</span>
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex items-center justify-center p-2 text-slate-400 hover:text-white hover:bg-[#132F54] rounded-xl transition-colors shrink-0 cursor-pointer"
              title={isCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
              aria-label={isCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
