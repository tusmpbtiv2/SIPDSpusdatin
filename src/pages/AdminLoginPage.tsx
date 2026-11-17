import React from 'react';
import { LandingPage } from './LandingPage';

interface AdminLoginPageProps {
  onBack: () => void;
  onSwitchToParent: () => void;
  onOpenPendaftaranBaru: () => void;
  onLoginSuccess: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onOpenPendaftaranBaru,
  onLoginSuccess
}) => {
  return (
    <LandingPage
      initialUserType="admin"
      onSelectPendaftaranBaru={onOpenPendaftaranBaru}
      onAdminLoginSuccess={onLoginSuccess}
    />
  );
};
