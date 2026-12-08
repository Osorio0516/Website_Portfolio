import React, { useEffect, useRef } from 'react';

export default function Bubbles() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const createBubble = () => {
      const bubble = document.createElement('div');
      bubble.className = 'bubble-img bubble-orb';

      const size = `${Math.random() * 20 + 10}px`;
      bubble.style.width = size;
      bubble.style.height = size;
      bubble.style.left = `${Math.random() * 100}%`;
      bubble.style.bottom = '-50px';
      bubble.style.opacity = String(Math.random() * 0.4 + 0.2);

      const duration = Math.random() * 6 + 4;
      bubble.style.animation = `floatUpImg ${duration}s linear forwards`;

      container.appendChild(bubble);
      window.setTimeout(() => {
        bubble.remove();
      }, duration * 1000);
    };

    const intervalId = window.setInterval(createBubble, 400);
    return () => {
      window.clearInterval(intervalId);
      container.innerHTML = '';
    };
  }, []);

  return <div id="bubbles-container" ref={containerRef} />;
}
