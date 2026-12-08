import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Bubbles from './components/Bubbles';
import Header from './components/Header';
import FloatingObjects from './components/FloatingObjects';
import HumanoidStage from './components/HumanoidStage';
import { HeroLeft, HeroRight } from './components/HeroColumns';
import PortfolioModal from './components/PortfolioModal';
import { FLAVOR_THEMES } from './data/portfolioData';

export default function App() {
  const [activeThemeId, setActiveThemeId] = useState('emerald');
  const [switchTrigger, setSwitchTrigger] = useState(0);
  const [activeSection, setActiveSection] = useState('home');
  const [customModelUrl, setCustomModelUrl] = useState(null);
  const [customFileName, setCustomFileName] = useState('');
  const [modelStatus, setModelStatus] = useState({
    isFallback: true,
    rigged: true,
    fileName: 'Built-in Humanoid',
    error: null,
  });

  const fileInputRef = useRef(null);
  const isSwitchingRef = useRef(false);

  // Sync body radial gradient CSS variables with GSAP (matching Soda timing)
  const handleSelectTheme = useCallback(
    (nextThemeId) => {
      if (isSwitchingRef.current || nextThemeId === activeThemeId) return;
      isSwitchingRef.current = true;

      const target = FLAVOR_THEMES[nextThemeId];
      if (nextThemeId === 'cobalt') {
        document.body.classList.add('blue-theme');
      } else {
        document.body.classList.remove('blue-theme');
      }

      gsap.to(document.body, {
        '--bg-inner': target.colors.inner,
        '--bg-mid': target.colors.mid,
        '--bg-outer': target.colors.outer,
        duration: 1.5,
        ease: 'power2.inOut',
      });

      setActiveThemeId(nextThemeId);
      setSwitchTrigger((prev) => prev + 1);

      window.setTimeout(() => {
        isSwitchingRef.current = false;
      }, 2100);
    },
    [activeThemeId]
  );

  const handleStepTheme = useCallback(
    (dir) => {
      const keys = Object.keys(FLAVOR_THEMES);
      const currentIdx = keys.indexOf(activeThemeId);
      const nextIdx = (currentIdx + dir + keys.length) % keys.length;
      handleSelectTheme(keys[nextIdx]);
    },
    [activeThemeId, handleSelectTheme]
  );

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (customModelUrl) {
      URL.revokeObjectURL(customModelUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    setCustomModelUrl(blobUrl);
    setCustomFileName(file.name);
  };

  useEffect(() => {
    return () => {
      if (customModelUrl) URL.revokeObjectURL(customModelUrl);
    };
  }, [customModelUrl]);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !/\.(glb|gltf)$/i.test(file.name)) return;

    if (customModelUrl) {
      URL.revokeObjectURL(customModelUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    setCustomModelUrl(blobUrl);
    setCustomFileName(file.name);
  };

  return (
    <div onDragOver={handleDragOver} onDrop={handleDrop}>
      <Bubbles />

      <Header
        activeSection={activeSection}
        onSelectSection={(sec) => setActiveSection(sec)}
        onOpenContact={() => setActiveSection('contact')}
      />

      <main className="hero">
        <div className="hero-content">
          <FloatingObjects activeThemeId={activeThemeId} switchTrigger={switchTrigger} />

          <HeroLeft onExploreWork={() => setActiveSection('projects')} />

          <HumanoidStage
            activeThemeId={activeThemeId}
            customModelUrl={customModelUrl}
            customFileName={customFileName}
            switchTrigger={switchTrigger}
            onModelStatus={setModelStatus}
          />

          <HeroRight
            activeThemeId={activeThemeId}
            onSelectTheme={handleSelectTheme}
            onStepTheme={handleStepTheme}
          />
        </div>
      </main>

      <div className="model-bar">
        <span className="model-dot" aria-hidden="true" />
        <span>
          {modelStatus.fileName}
          {modelStatus.isFallback ? ' · Drop .glb or place at public/models/humanoid.glb' : modelStatus.rigged ? ' · Head gaze active' : ' · Full-model gaze active'}
        </span>
        <button
          type="button"
          className="model-upload-btn"
          onClick={() => fileInputRef.current?.click()}
        >
          Load .glb
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf"
          hidden
          onChange={handleFileChange}
        />
      </div>

      <PortfolioModal
        section={activeSection}
        activeThemeId={activeThemeId}
        onClose={() => setActiveSection('home')}
        onPickLocalGlb={() => fileInputRef.current?.click()}
      />

      <svg style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}>
        <filter id="frosted">
          <feTurbulence type="fractalNoise" baseFrequency="0.0125" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="80" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    </div>
  );
}
