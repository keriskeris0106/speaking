// Pure zero-dependency confetti animation helper
export const triggerConfetti = () => {
  try {
    const count = 50;
    const defaults = {
      origin: { y: 0.7 }
    };

    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.innerText = ['🎉', '⭐', '✨', '🚀', '👑', '🔥'][Math.floor(Math.random() * 6)];
      el.style.position = 'fixed';
      el.style.left = `${Math.random() * 100}vw`;
      el.style.top = '70vh';
      el.style.fontSize = `${Math.random() * 20 + 16}px`;
      el.style.pointerEvents = 'none';
      el.style.zIndex = '9999';
      el.style.transition = 'all 1.5s cubic-bezier(0.25, 1, 0.5, 1)';
      el.style.transform = `translate3d(${(Math.random() - 0.5) * 300}px, -${Math.random() * 400 + 100}px, 0) rotate(${Math.random() * 360}deg)`;
      el.style.opacity = '1';

      document.body.appendChild(el);

      setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 1500);
      }, 50);
    }
  } catch (e) {
    console.warn('Confetti error:', e);
  }
};
