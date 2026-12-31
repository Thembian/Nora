import React from 'react';
import { ArrowLeft } from 'lucide-react';

export function BackButton({ label, onClick, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 32,
        padding: '0 12px 0 10px',
        border: '1px solid #CBD5E1',
        borderRadius: 'var(--radius-control, 9px)',
        background: '#FFFFFF',
        color: '#01143F',
        fontSize: 12.5,
        fontWeight: 600,
        lineHeight: 1,
        fontFamily: 'inherit',
        cursor: 'pointer',
        boxShadow: '0 1px 2px rgba(1, 20, 63, 0.04)',
        alignSelf: 'flex-start',
        width: 'fit-content',
        transition: 'background 140ms ease, border-color 140ms ease',
        ...style
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = '#F8FAFC';
        e.currentTarget.style.borderColor = '#94A3B8';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = '#FFFFFF';
        e.currentTarget.style.borderColor = '#CBD5E1';
      }}
    >
      <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
