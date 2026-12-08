import React from 'react';
import { FLAVOR_THEMES, PORTFOLIO_CONFIG } from '../data/portfolioData';

function CardPreviewArt({ themeId }) {
  if (themeId === 'cobalt') {
    return (
      <svg className="card-art" viewBox="0 0 140 160" aria-hidden="true">
        <defs>
          <radialGradient id="cobalt-card-orb" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#fbcfe8" />
            <stop offset="38%" stopColor="#38bdf8" />
            <stop offset="85%" stopColor="#0b4f8a" />
            <stop offset="100%" stopColor="#010c14" />
          </radialGradient>
        </defs>
        <ellipse
          cx="70"
          cy="82"
          rx="58"
          ry="20"
          transform="rotate(-22 70 82)"
          fill="none"
          stroke="rgba(251,207,232,0.65)"
          strokeWidth="3"
        />
        <circle cx="70" cy="82" r="40" fill="url(#cobalt-card-orb)" />
        <ellipse cx="55" cy="64" rx="11" ry="6" transform="rotate(-30 55 64)" fill="rgba(255,255,255,0.6)" />
      </svg>
    );
  }

  return (
    <svg className="card-art" viewBox="0 0 140 160" aria-hidden="true">
      <defs>
        <linearGradient id="emerald-card-gem" x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="40%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#044e3b" />
        </linearGradient>
      </defs>
      <polygon
        points="70,18 118,56 98,136 42,136 22,56"
        fill="url(#emerald-card-gem)"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
      />
      <polygon points="70,18 118,56 70,76 22,56" fill="rgba(255,255,255,0.24)" />
      <polygon points="70,76 118,56 98,136" fill="rgba(1,20,17,0.28)" />
    </svg>
  );
}

export function HeroLeft({ onExploreWork }) {
  return (
    <div className="hero-left">
      <h1 className="main-title large-animation-1">
        <span className="outline">{PORTFOLIO_CONFIG.leftHeadlineTop}</span>
        <br />
        {PORTFOLIO_CONFIG.leftHeadlineBottom}
      </h1>

      <p className="description">{PORTFOLIO_CONFIG.description}</p>

      <div className="cta-group">
        <button type="button" className="primary-btn" onClick={onExploreWork}>
          {PORTFOLIO_CONFIG.primaryCtaLabel}
          <span className="plus-icon">+</span>
        </button>
      </div>

      <div className="award-badge">
        <div className="award-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M12 15L15 18L19 14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M7 10L12 15L17 10"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="award-text">
          <span className="award-title">{PORTFOLIO_CONFIG.roleBadgeTitle}</span>
          <span className="award-subtitle">{PORTFOLIO_CONFIG.roleBadgeSubtitle}</span>
        </div>
      </div>
    </div>
  );
}

export function HeroRight({ activeThemeId, onSelectTheme, onStepTheme }) {
  const themeKeys = Object.keys(FLAVOR_THEMES);

  return (
    <div className="hero-right">
      <div className="product-carousel">
        <div className="carousel-cards">
          {themeKeys.map((key) => {
            const item = FLAVOR_THEMES[key];
            const isActive = activeThemeId === item.id;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`card ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTheme(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTheme(item.id);
                  }
                }}
              >
                <div className="card-art-wrap" style={item.id === 'cobalt' ? { filter: 'brightness(0.88)' } : undefined}>
                  <CardPreviewArt themeId={item.id} />
                </div>
                <div className="card-info">
                  <span>{item.title}</span>
                  <span>{item.subtitle}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="carousel-nav">
          <button type="button" className="nav-arrow" aria-label="Previous project theme" onClick={() => onStepTheme(-1)}>
            ←
          </button>
          <button type="button" className="nav-arrow" aria-label="Next project theme" onClick={() => onStepTheme(1)}>
            →
          </button>
        </div>
      </div>

      <h2 className="side-title large-animation-1">
        <span className="outline">{PORTFOLIO_CONFIG.rightHeadlineTop}</span>
        <br />
        {PORTFOLIO_CONFIG.rightHeadlineBottom}
      </h2>
    </div>
  );
}
