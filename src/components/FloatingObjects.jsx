import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const FG_ITEMS = [
  { id: 'b1', className: 'b1' },
  { id: 'b2', className: 'b2' },
  { id: 'b3', className: 'b3' },
  { id: 'b4', className: 'b4' },
  { id: 'b5', className: 'b5' },
  { id: 'b6', className: 'b6' },
];

const BG_ITEMS = [
  { id: 'b7', className: 'b7' },
  { id: 'b8', className: 'b8' },
  { id: 'b9', className: 'b9' },
];

const LEAF_ITEMS = ['l1', 'l2', 'l3', 'l4'];

function FloatingPropVisual({ shapeMode, index }) {
  if (shapeMode === 'cobalt') {
    const gradId = `cobalt-orb-${index}`;
    return (
      <svg viewBox="0 0 120 120" className="floating-svg" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fbcfe8" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.88" />
            <stop offset="80%" stopColor="#0b4f8a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#010c14" stopOpacity="1" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="36" fill={`url(#${gradId})`} />
        <ellipse
          cx="60"
          cy="60"
          rx="52"
          ry="16"
          transform="rotate(-24 60 60)"
          fill="none"
          stroke="rgba(251, 207, 232, 0.55)"
          strokeWidth="2.5"
        />
        <ellipse cx="47" cy="44" rx="10" ry="6" transform="rotate(-30 47 44)" fill="rgba(255,255,255,0.55)" />
      </svg>
    );
  }

  const gemGradId = `emerald-gem-${index}`;
  return (
    <svg viewBox="0 0 120 120" className="floating-svg" aria-hidden="true">
      <defs>
        <linearGradient id={gemGradId} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#fbcfe8" stopOpacity="0.9" />
          <stop offset="40%" stopColor="#34d399" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#044e3b" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <polygon
        points="60,12 100,42 84,102 36,102 20,42"
        fill={`url(#${gemGradId})`}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
      />
      <polygon points="60,12 100,42 60,56 20,42" fill="rgba(255,255,255,0.22)" />
      <polygon points="60,56 100,42 84,102" fill="rgba(1,20,17,0.25)" />
    </svg>
  );
}

function LeafVisual({ index }) {
  const leafGradId = `leaf-grad-${index}`;
  return (
    <svg viewBox="0 0 100 100" className="floating-svg" aria-hidden="true">
      <defs>
        <linearGradient id={leafGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="100%" stopColor="rgba(16,185,129,0.12)" />
        </linearGradient>
      </defs>
      <path
        d="M15 85 C15 35, 50 15, 88 12 C85 50, 65 85, 15 85 Z"
        fill={`url(#${leafGradId})`}
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="1.5"
      />
      <path d="M18 82 Q52 48 84 16" fill="none" stroke="rgba(251,207,232,0.3)" strokeWidth="1.2" />
    </svg>
  );
}

export default function FloatingObjects({ activeThemeId, switchTrigger }) {
  const fgRef = useRef(null);
  const bgRef = useRef(null);
  const leavesRef = useRef(null);
  const berryRefs = useRef([]);
  const leafRefs = useRef([]);
  const isSwitchingRef = useRef(false);
  const [displayedShape, setDisplayedShape] = useState(activeThemeId);

  // Initialize Soda random starting angles
  useEffect(() => {
    berryRefs.current.forEach((el) => {
      if (!el) return;
      el.dataset.rx = '0';
      el.dataset.ry = '0';
      el.dataset.angle = String(Math.random() * 360);
      el.dataset.baseX = '0';
      el.dataset.baseY = '0';
    });
  }, []);

  // Choreographed implode -> swap -> explode transition on flavor/project switch
  useEffect(() => {
    if (switchTrigger === 0) return;

    const berries = berryRefs.current.filter(Boolean);
    if (berries.length === 0) return;

    isSwitchingRef.current = true;
    let completed = 0;

    berries.forEach((berry) => {
      const bW = berry.offsetWidth / 2;
      const bH = berry.offsetHeight / 2;
      const centerX = window.innerWidth / 2 - berry.offsetLeft - bW;
      const centerY = window.innerHeight / 2 - berry.offsetTop - bH;

      const startAngle = parseFloat(berry.dataset.angle) || 0;
      const currentBaseX = parseFloat(berry.dataset.baseX) || 0;
      const currentBaseY = parseFloat(berry.dataset.baseY) || 0;

      const nextBaseX = (Math.random() - 0.5) * 200;
      const nextBaseY = (Math.random() - 0.5) * 200;

      gsap.set(berry, {
        rotation: startAngle,
        x: currentBaseX,
        y: currentBaseY,
      });

      const tl = gsap.timeline();
      tl.to(berry, {
        x: centerX,
        y: centerY,
        rotation: startAngle + 45,
        scale: 0.1,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.in',
        onComplete: () => {
          setDisplayedShape(activeThemeId);
        },
      })
        .to(berry, { duration: 0.3 })
        .to(berry, {
          x: nextBaseX,
          y: nextBaseY,
          rotation: startAngle + 90,
          scale: 1,
          opacity: 1,
          duration: 0.9,
          ease: 'back.out(1.5)',
          onComplete: () => {
            berry.dataset.angle = String(startAngle + 90);
            berry.dataset.baseX = String(nextBaseX);
            berry.dataset.baseY = String(nextBaseY);
            berry.dataset.rx = '0';
            berry.dataset.ry = '0';

            completed += 1;
            if (completed === berries.length) {
              isSwitchingRef.current = false;
            }
          },
        });
    });
  }, [switchTrigger, activeThemeId]);

  // Continuous parallax, 400px cursor repulsion force field, and sinusoidal float
  useEffect(() => {
    const mouse = { x: 0, y: 0, px: -9999, py: -9999 };
    const currentMouse = { x: 0, y: 0 };

    const onMouseMove = (e) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = 0;
    const durations = [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10];

    const animate = () => {
      const time = Date.now() * 0.001;
      currentMouse.x += (mouse.x - currentMouse.x) * 0.05;
      currentMouse.y += (mouse.y - currentMouse.y) * 0.05;

      if (fgRef.current) {
        fgRef.current.style.transform = `translate(${currentMouse.x * 60}px, ${currentMouse.y * 60}px)`;
      }
      if (bgRef.current) {
        bgRef.current.style.transform = `translate(${currentMouse.x * -30}px, ${currentMouse.y * -30}px)`;
      }
      if (leavesRef.current) {
        leavesRef.current.style.transform = `translate(${currentMouse.x * -15}px, ${currentMouse.y * -15}px)`;
      }

      if (!isSwitchingRef.current) {
        berryRefs.current.forEach((berry, i) => {
          if (!berry) return;
          const rect = berry.getBoundingClientRect();
          const berryX = rect.left + rect.width / 2;
          const berryY = rect.top + rect.height / 2;

          const diffX = mouse.px - berryX;
          const diffY = mouse.py - berryY;
          const distance = Math.sqrt(diffX * diffX + diffY * diffY);

          let targetRx = 0;
          let targetRy = 0;
          let speedMult = 1;

          if (distance > 0.001 && distance < 400) {
            const force = (400 - distance) / 400;
            targetRx = (diffX / distance) * force * -80;
            targetRy = (diffY / distance) * force * -80;
            speedMult = 1 + force * 5;
          }

          let rx = parseFloat(berry.dataset.rx) || 0;
          let ry = parseFloat(berry.dataset.ry) || 0;
          let angle = parseFloat(berry.dataset.angle) || 0;
          const baseX = parseFloat(berry.dataset.baseX) || 0;
          const baseY = parseFloat(berry.dataset.baseY) || 0;

          rx += (targetRx - rx) * 0.1;
          ry += (targetRy - ry) * 0.1;
          angle += 0.2 * speedMult;

          berry.dataset.rx = String(rx);
          berry.dataset.ry = String(ry);
          berry.dataset.angle = String(angle);

          const dur = durations[i % 9];
          const phase = (time + i * 0.7) * ((Math.PI * 2) / dur);
          const floatY = Math.sin(phase) * 15;
          const floatAngle = Math.cos(phase) * 6;

          berry.style.transform = `translate(calc(${rx + baseX}px), calc(${ry + baseY}px + ${floatY}px)) rotate(calc(${angle}deg + ${floatAngle}deg))`;
        });
      }

      leafRefs.current.forEach((leaf, i) => {
        if (!leaf) return;
        const dur = 10 + i * 2;
        const phase = (time + i * 1.2) * ((Math.PI * 2) / dur);
        const floatY = Math.sin(phase) * 20;
        const floatX = Math.cos(phase * 0.5) * 15;
        const floatAngle = Math.sin(phase * 0.3) * 15;
        leaf.style.transform = `translate(${floatX}px, ${floatY}px) rotate(${floatAngle}deg)`;
      });

      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <>
      <div ref={leavesRef} className="leaves-container">
        {LEAF_ITEMS.map((cls, i) => (
          <div
            key={cls}
            ref={(el) => {
              leafRefs.current[i] = el;
            }}
            className={`leaf ${cls}`}
          >
            <LeafVisual index={i} />
          </div>
        ))}
      </div>

      <div ref={bgRef} className="berries-container-bg">
        {BG_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              berryRefs.current[FG_ITEMS.length + idx] = el;
            }}
            className={`berry ${item.className}`}
          >
            <FloatingPropVisual shapeMode={displayedShape} index={FG_ITEMS.length + idx} />
          </div>
        ))}
      </div>

      <div ref={fgRef} className="berries-container">
        {FG_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              berryRefs.current[idx] = el;
            }}
            className={`berry ${item.className}`}
          >
            <FloatingPropVisual shapeMode={displayedShape} index={idx} />
          </div>
        ))}
      </div>
    </>
  );
}
