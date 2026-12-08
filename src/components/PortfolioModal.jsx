import React, { useEffect, useState } from 'react';
import {
  FLAVOR_THEMES,
  PORTFOLIO_CONFIG,
  PROJECTS_LIST,
  REVIEWS_LIST,
  SKILLS_LIST,
} from '../data/portfolioData';

export default function PortfolioModal({ section, activeThemeId, onClose, onPickLocalGlb }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!section || section === 'home') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, onClose]);

  if (!section || section === 'home') return null;

  const currentTheme = FLAVOR_THEMES[activeThemeId];

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(PORTFOLIO_CONFIG.email);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="portfolio-modal-backdrop" onClick={onClose}>
      <section
        className="portfolio-modal glass"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close" aria-label="Close panel" onClick={onClose}>
          ✕
        </button>

        {section === 'projects' && (
          <div className="modal-body">
            <span className="modal-eyebrow">SELECTED WORK · {currentTheme.title.toUpperCase()}</span>
            <h3 className="modal-title">Featured Projects</h3>
            <p className="modal-lead">{currentTheme.projectSummary}</p>
            <div className="modal-grid">
              {PROJECTS_LIST.map((project) => (
                <article key={project.title} className="modal-card">
                  <div className="modal-card-meta">
                    <span>{project.category}</span>
                    <span>{project.year}</span>
                  </div>
                  <h4>{project.title}</h4>
                  <p>{project.description}</p>
                  <div className="tag-row">
                    {project.stack.map((tech) => (
                      <span key={tech} className="pill-tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {section === 'skills' && (
          <div className="modal-body">
            <span className="modal-eyebrow">CAPABILITIES & TOOLING</span>
            <h3 className="modal-title">Technical Stack</h3>
            <div className="modal-grid">
              {SKILLS_LIST.map((group) => (
                <article key={group.group} className="modal-card">
                  <h4>{group.group}</h4>
                  <div className="tag-row">
                    {group.items.map((skill) => (
                      <span key={skill} className="pill-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className="modal-body">
            <span className="modal-eyebrow">ABOUT & 3D AVATAR</span>
            <h3 className="modal-title">Interactive Craft</h3>
            <p className="modal-lead">
              I build expressive digital portfolios, spatial WebGL interfaces, and tactile web apps.
              This stage loads any rigged or static humanoid <code>.glb</code> from{' '}
              <code>public/models/humanoid.glb</code> and binds its gaze to your cursor in real time.
            </p>
            <div className="modal-actions-row">
              <button type="button" className="primary-btn" onClick={onPickLocalGlb}>
                Preview Local .glb
                <span className="plus-icon">+</span>
              </button>
              <span className="modal-note">{PORTFOLIO_CONFIG.location}</span>
            </div>
          </div>
        )}

        {section === 'reviews' && (
          <div className="modal-body">
            <span className="modal-eyebrow">CLIENT NOTES</span>
            <h3 className="modal-title">Collaborations</h3>
            <div className="modal-grid">
              {REVIEWS_LIST.map((review) => (
                <article key={review.author} className="modal-card">
                  <p className="quote-text">“{review.quote}”</p>
                  <div className="quote-author">
                    <strong>{review.author}</strong>
                    <span>{review.role}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {section === 'contact' && (
          <div className="modal-body">
            <span className="modal-eyebrow">LET&apos;S COLLABORATE</span>
            <h3 className="modal-title">Get In Touch</h3>
            <p className="modal-lead">
              Open for freelance creative development, interactive 3D landing pages, and product
              design partnerships.
            </p>
            <div className="modal-actions-row">
              <button type="button" className="primary-btn" onClick={handleCopyEmail}>
                {copied ? 'Copied Email!' : PORTFOLIO_CONFIG.email}
                <span className="plus-icon">+</span>
              </button>
              <div className="social-links">
                {PORTFOLIO_CONFIG.socials.map((s) => (
                  <a key={s.label} href={s.url} target="_blank" rel="noreferrer" className="pill-tag link-pill">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
