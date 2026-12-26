(() => {
  for (const box of document.querySelectorAll('.compare')) {
    const afterWrap = box.querySelector('.compare-after');
    const handle = box.querySelector('.compare-handle');
    const range = box.querySelector('input[type="range"]');
    if (!afterWrap || !handle || !range) continue;

    let pct = Number(range.value || 50);
    const apply = (val) => {
      pct = Math.max(0, Math.min(100, val));
      afterWrap.style.clipPath = `inset(0 0 0 ${pct}%)`;
      handle.style.left = `${pct}%`;
      range.value = String(Math.round(pct));
      range.setAttribute('aria-valuenow', String(Math.round(pct)));
    };
    apply(pct);

    const setFromClientX = (clientX) => {
      const r = box.getBoundingClientRect();
      if (r.width <= 0) return;
      apply(((clientX - r.left) / r.width) * 100);
    };

    let dragging = false;
    box.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      box.setPointerCapture(e.pointerId);
      setFromClientX(e.clientX);
    });
    box.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setFromClientX(e.clientX);
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      if (box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);

    range.addEventListener('input', () => apply(Number(range.value)));
  }
})();
