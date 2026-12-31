// A small character hops across the four letter blocks. Press a block to call it over.
(() => {
  const stage = document.getElementById('stage');
  const hopper = document.getElementById('hopper');
  const body = hopper.firstElementChild;
  const blocks = [...stage.querySelectorAll('.block')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0, dir = 1, busy = false, queued = null, visible = true, lastPress = -1e9;

  // Where the character stands on block i.
  const spot = (i) => ({
    x: blocks[i].offsetLeft + (blocks[i].offsetWidth - hopper.offsetWidth) / 2,
    y: blocks[i].offsetTop - hopper.offsetHeight,
  });
  const place = ({ x, y }) => `translate(${x}px, ${y}px)`;
  const settle = () => { hopper.style.transform = place(spot(at)); };

  async function hop(to) {
    if (busy) { queued = to; return; }
    const a = spot(at), b = spot(to);
    const same = to === at;
    body.style.setProperty('--look', same ? '0' : to > at ? '45%' : '-45%');
    at = to;
    if (still.matches) { settle(); return; }

    busy = true;
    const size = hopper.offsetHeight;
    const lift = size * 0.9 + Math.max(0, a.y - b.y) * 0.25;
    const time = 420 + Math.abs(b.x - a.x) * 0.25;
    const path = Array.from({ length: 21 }, (_, i) => {
      const t = i / 20;
      return { transform: place({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t - lift * 4 * t * (1 - t),
      }) };
    });

    await body.animate([{ transform: 'none' }, { transform: 'scale(1.18, 0.76)' }],
      { duration: 110, easing: 'ease-out' }).finished;
    body.animate([{ transform: 'scale(0.86, 1.18)' }, { transform: 'none' }], { duration: time });
    await hopper.animate(path, { duration: time }).finished;
    settle();

    // Landing: the block gives a little and the character squashes with it.
    const dip = { duration: 260, easing: 'ease-out' };
    const down = ['none', 'translateY(10px)', 'none'];
    blocks[to].animate({ transform: down }, dip);
    await body.animate({ transform: ['none', 'translateY(10px) scale(1.25, 0.7)', 'none'] }, dip).finished;
    busy = false;
    if (queued !== null) { const next = queued; queued = null; hop(next); }
  }

  blocks.forEach((block, i) => block.addEventListener('click', () => {
    lastPress = performance.now();
    hop(i);
  }));

  // Left alone, it wanders back and forth.
  setInterval(() => {
    if (busy || !visible || document.hidden || still.matches || performance.now() - lastPress < 4000) return;
    if (at + dir < 0 || at + dir >= blocks.length) dir = -dir;
    hop(at + dir);
  }, 1500);

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  new ResizeObserver(settle).observe(stage);
  settle();
})();
