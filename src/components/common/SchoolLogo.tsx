import React, { useState } from 'react';
import { useSchoolProfile } from '../../services/schoolService';

interface SchoolLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  lightText?: boolean;
}

const LOCAL_AUTHENTIC_LOGO = '/assets/school-kop-logo.png';

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  className = '',
  size = 48,
  showText = false,
  lightText = false
}) => {
  const { profile } = useSchoolProfile();
  const [imgSrc, setImgSrc] = useState<string>(LOCAL_AUTHENTIC_LOGO);
  const [useFallbackSvg, setUseFallbackSvg] = useState<boolean>(false);

  const resolvedSrc = imgSrc || profile.logo_url || LOCAL_AUTHENTIC_LOGO;

  return (
    <div className={`flex items-center gap-3 shrink-0 ${className}`}>
      {!useFallbackSvg ? (
        <div
          className="shrink-0 flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <img
            src={resolvedSrc}
            alt={`Logo ${profile.nama_sekolah}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain select-none"
            onError={() => {
              if (imgSrc !== profile.logo_url && profile.logo_url) {
                setImgSrc(profile.logo_url);
              } else {
                setUseFallbackSvg(true);
              }
            }}
          />
        </div>
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 drop-shadow-xs"
          aria-label={`Logo ${profile.nama_sekolah}`}
        >
          <circle cx="60" cy="60" r="56" fill="#0B1F3A" stroke="#E5AE36" strokeWidth="3" />
          <circle cx="60" cy="60" r="50" fill="#155EEF" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 2" />
          <path
            d="M60 22 C78 22 86 28 86 48 C86 70 60 92 60 92 C60 92 34 70 34 48 C34 28 42 22 60 22 Z"
            fill="#FFFFFF"
            stroke="#E5AE36"
            strokeWidth="1.5"
          />
          <path
            d="M44 64 C49 61 55 62 60 64 C65 62 71 61 76 64 V76 C71 73 65 74 60 76 C55 74 49 73 44 76 Z"
            fill="#0B1F3A"
          />
          <line x1="60" y1="64" x2="60" y2="76" stroke="#FFFFFF" strokeWidth="1.5" />
          <polygon
            points="60,28 62,33 67,33 63,36 64.5,41 60,38 55.5,41 57,36 53,33 58,33"
            fill="#E5AE36"
          />
        </svg>
      )}

      {showText && (
        <div className="flex flex-col min-w-0">
          <span
            className={`font-extrabold tracking-tight leading-tight truncate text-sm sm:text-base ${
              lightText ? 'text-white' : 'text-[#172B4D]'
            }`}
          >
            {profile.nama_sekolah}
          </span>
          <span
            className={`text-[11px] font-medium tracking-wide truncate ${
              lightText ? 'text-slate-300' : 'text-[#64748B]'
            }`}
          >
            Sistem Informasi Pengelolaan Data Siswa (SIPDS)
          </span>
        </div>
      )}
    </div>
  );
};
