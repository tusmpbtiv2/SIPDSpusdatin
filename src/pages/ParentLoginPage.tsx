import React from 'react';
import { LandingPage } from './LandingPage';

interface ParentLoginPageProps {
  onBack: () => void;
  onSwitchToAdmin: () => void;
  onOpenPendaftaranBaru: () => void;
  onLoginSuccess: () => void;
}

export const ParentLoginPage: React.FC<ParentLoginPageProps> = ({
  onOpenPendaftaranBaru,
  onLoginSuccess
}) => {
  return (
    <LandingPage
      initialUserType="parent"
      onSelectPendaftaranBaru={onOpenPendaftaranBaru}
      onParentLoginSuccess={onLoginSuccess}
    />
  );
};
