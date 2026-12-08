import React from 'react';
import { NAV_ITEMS, PORTFOLIO_CONFIG } from '../data/portfolioData';

export default function Header({ activeSection, onSelectSection, onOpenContact }) {
  return (
    <header className="header">
      <div className="logo">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
          <path d="M12 8V16M8 12H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>{PORTFOLIO_CONFIG.brandName}</span>
      </div>

      <nav className="nav glass" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
            onClick={() => onSelectSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <button type="button" className="contact-btn" onClick={onOpenContact}>
        {PORTFOLIO_CONFIG.contactBtnLabel}
      </button>
    </header>
  );
}
