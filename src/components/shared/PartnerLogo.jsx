import React, { useEffect, useState } from 'react';
import thembianLogo from '../../assets/brand/thembian-logo.jpg';
import { PARTNER_BRAND } from '../../data/config.js';

export const PARTNER_LOGO_KEY = 'nora_partner_logo';
export const PARTNER_LOGO_EVENT = 'nora:partner-logo-changed';

export function readStoredPartnerLogo() {
  try {
    return window.localStorage.getItem(PARTNER_LOGO_KEY) || '';
  } catch {
    return '';
  }
}

export function PartnerLogo({ height = 32, variant = 'light', style }) {
  const [customLogo, setCustomLogo] = useState(readStoredPartnerLogo);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const sync = () => {
      setCustomLogo(readStoredPartnerLogo());
      setBroken(false);
    };
    window.addEventListener(PARTNER_LOGO_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PARTNER_LOGO_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const logoSrc = customLogo || PARTNER_BRAND?.logo || thembianLogo;

  if (!logoSrc || broken) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          height,
          padding: '0 10px',
          borderRadius: 6,
          border: variant === 'dark' ? '1px solid rgba(255,255,255,0.22)' : '1px solid #CBD5E1',
          background: variant === 'dark' ? 'rgba(255,255,255,0.08)' : '#F8FAFC',
          color: variant === 'dark' ? '#FFFFFF' : '#01143F',
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: '0.02em',
          whiteSpace: 'nowrap',
          ...style
        }}
      >
        {PARTNER_BRAND?.name || 'Partner'}
      </span>
    );
  }

  return (
    <img
      src={logoSrc}
      alt={PARTNER_BRAND.alt || PARTNER_BRAND.name}
      title={PARTNER_BRAND.name}
      onError={() => setBroken(true)}
      style={{
        display: 'block',
        height,
        width: 'auto',
        maxWidth: 160,
        objectFit: 'contain',
        borderRadius: 5,
        flexShrink: 0,
        ...style
      }}
    />
  );
}
