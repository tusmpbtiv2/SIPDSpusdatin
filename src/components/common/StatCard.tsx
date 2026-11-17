import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode | LucideIcon;
  trend?: string;
  accent?: 'blue' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  accent = 'blue',
  onClick,
  className = ''
}) => {
  const accentStyles: Record<
    NonNullable<StatCardProps['accent']>,
    { border: string; iconBg: string; iconText: string }
  > = {
    blue: {
      border: 'border-slate-200/90 hover:border-[#155EEF]/35',
      iconBg: 'bg-[#EAF2FF]',
      iconText: 'text-[#155EEF]'
    },
    indigo: {
      border: 'border-slate-200/90 hover:border-[#0B1F3A]/35',
      iconBg: 'bg-[#0B1F3A]/10',
      iconText: 'text-[#0B1F3A]'
    },
    emerald: {
      border: 'border-slate-200/90 hover:border-[#10B981]/35',
      iconBg: 'bg-[#ECFDF5]',
      iconText: 'text-[#10B981]'
    },
    amber: {
      border: 'border-slate-200/90 hover:border-[#E5AE36]/45',
      iconBg: 'bg-[#FEF7E6]',
      iconText: 'text-[#D97706]'
    },
    rose: {
      border: 'border-slate-200/90 hover:border-[#EF4444]/35',
      iconBg: 'bg-[#FEF2F2]',
      iconText: 'text-[#EF4444]'
    },
    slate: {
      border: 'border-slate-200/90 hover:border-slate-300',
      iconBg: 'bg-[#F5F7FB]',
      iconText: 'text-[#172B4D]'
    }
  };

  const style = accentStyles[accent] || accentStyles.blue;

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && 'render' in icon)) {
      const IconComponent = icon as LucideIcon;
      return <IconComponent className="w-5 h-5" />;
    }
    return icon;
  };

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`p-4 sm:p-5 bg-white rounded-2xl border ${style.border} shadow-[0_1px_3px_0_rgba(11,31,58,0.04)] hover:shadow-[0_10px_24px_-6px_rgba(11,31,58,0.08)] transition-all duration-150 flex flex-col justify-between ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-[#64748B] block truncate">
            {title}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-[#172B4D] mt-1.5 tabular-nums tracking-tight">
            {value}
          </div>
        </div>
        {icon && (
          <div
            className={`w-10 h-10 rounded-xl ${style.iconBg} ${style.iconText} flex items-center justify-center shrink-0`}
          >
            {renderIcon()}
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-[#64748B]">
          {subtitle && <span className="truncate">{subtitle}</span>}
          {trend && (
            <span className="font-semibold text-[#172B4D] tabular-nums shrink-0">
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const StatisticCard = StatCard;
