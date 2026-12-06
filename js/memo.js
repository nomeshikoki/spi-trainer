// メモ用紙（本番の筆記用具の代わり）。マウス・指・ペンで書ける
export class MemoPad {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'pen';
    this.drawing = false;
    this.strokes = [];
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(ev, () => (this.drawing = false));
  }
  pos(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  down(e) {
    e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId);
    this.drawing = true;
    this.strokes.push({ mode: this.mode, pts: [this.pos(e)] });
    this.redraw();
  }
  move(e) {
    if (!this.drawing) return;
    this.strokes[this.strokes.length - 1].pts.push(this.pos(e));
    this.redraw();
  }
  undo() {
    this.strokes.pop();
    this.redraw();
  }
  clear() {
    this.strokes = [];
    this.redraw();
  }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.redraw();
  }
  redraw() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      ctx.globalCompositeOperation = s.mode === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = '#1f2a44';
      ctx.lineWidth = s.mode === 'eraser' ? 22 : 2.2;
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
