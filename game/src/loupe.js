'use strict';
/* Twin loupe: one magnifier, two panels. Hovering either picture parks a
 * 2.2x lens at the same coordinates on BOTH twins, so a suspicious detail
 * can be compared pixel for pixel without moving your eyes. */
window.TwinLoupe = (function () {
  const RADIUS = 82;
  const ZOOM = 2.2;

  function drawTwinLoupe(c, cache, x, y, W, H) {
    if (!cache) return;
    const src = (RADIUS * 2) / ZOOM; // source window that fills the lens
    c.save();
    c.beginPath(); c.arc(x, y + 5, RADIUS, 0, Math.PI * 2);
    c.fillStyle = 'rgba(20,24,48,.35)'; c.fill();
    c.beginPath(); c.arc(x, y, RADIUS, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#fffaf0'; c.fillRect(x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2);
    c.imageSmoothingEnabled = true;
    c.drawImage(cache, x - src / 2, y - src / 2, src, src,
      x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2);
    const sheen = c.createLinearGradient(x - RADIUS, y - RADIUS, x + RADIUS, y + RADIUS);
    sheen.addColorStop(0, 'rgba(255,255,255,.20)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    c.fillStyle = sheen; c.fillRect(x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2);
    c.restore();
    c.beginPath(); c.arc(x, y, RADIUS, 0, Math.PI * 2);
    c.strokeStyle = '#1d2440'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.arc(x, y, RADIUS - 4, 0, Math.PI * 2);
    c.strokeStyle = '#f2b134'; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = 'rgba(228,87,46,.9)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 15, y); c.lineTo(x - 5, y);
    c.moveTo(x + 5, y); c.lineTo(x + 15, y);
    c.moveTo(x, y - 15); c.lineTo(x, y - 5);
    c.moveTo(x, y + 5); c.lineTo(x, y + 15);
    c.stroke();
    c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2);
    c.fillStyle = '#e4572e'; c.fill();
    const hx = x + RADIUS * 0.72, hy = y + RADIUS * 0.72;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 20, hy + 20);
    c.strokeStyle = '#1d2440'; c.lineWidth = 11; c.stroke();
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 20, hy + 20);
    c.strokeStyle = '#e4572e'; c.lineWidth = 6; c.stroke();
  }

  return { drawTwinLoupe, RADIUS, ZOOM };
})();
