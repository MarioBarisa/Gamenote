let hoverTiltLoading = null;

export function ensureHoverTilt() {
  if (typeof customElements === 'undefined' || customElements.get('hover-tilt') || hoverTiltLoading) return;
  hoverTiltLoading = import('hover-tilt/web-component').catch(error => {
    hoverTiltLoading = null;
    console.error('TCG efekt nije moguće učitati.', error);
  });
}

export function tiltAttributes(variant) {
  const glareHue = { gold: '45', holo: '270', prism: '180' };
  return {
    'tilt-factor': '1.4',
    'scale-factor': '1.04',
    shadow: true,
    'shadow-blur': '18',
    'glare-intensity': '0.4',
    'glare-hue': glareHue[variant] || '270',
    'blend-mode': 'overlay',
    'spring-options': '{"stiffness": 0.25, "damping": 0.75}',
    'exit-delay': '120'
  };
}
