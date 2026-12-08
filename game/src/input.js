// Sunset Strikers — keyboard and mouse input. The game reads this one object:
// movement axes, action edges (pass / shoot pressed this frame), the mouse
// position in canvas pixels, and clicks the game turns into aimed passes.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since the last frame was read
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clicked = null; // {x, y} of the latest click, cleared after read
    this.anyGesture = false; // true once the player has pressed anything

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.key.toLowerCase());
      this.keys.add(event.key.toLowerCase());
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouseDown = true;
      this.clicked = { x: this.mouseX, y: this.mouseY };
      this.anyGesture = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  isDown(...names) {
    return names.some((name) => this.keys.has(name));
  }

  wasPressed(...names) {
    return names.some((name) => this.pressed.has(name));
  }

  // Movement axis from WASD or the arrow keys, normalized to length 1.
  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.isDown('a', 'arrowleft')) x -= 1;
    if (this.isDown('d', 'arrowright')) x += 1;
    if (this.isDown('w', 'arrowup')) y -= 1;
    if (this.isDown('s', 'arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get sprint() {
    return this.isDown('shift');
  }

  get passPressed() {
    return this.wasPressed(' ', 'j', 'x');
  }

  get shootHeld() {
    return this.isDown('k', 'l');
  }

  get shootPressed() {
    return this.wasPressed('k', 'l');
  }

  // Consume the edge-triggered state after each frame so a press fires once.
  endFrame() {
    this.pressed.clear();
    this.clicked = null;
  }
}
