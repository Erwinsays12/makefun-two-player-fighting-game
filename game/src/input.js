// Keyboard + mouse input for both players, plus the title-screen buttons.
// P1: A/D move, W jump, S block, F jab, G kick, H special, S+G sweep, W+F uppercut.
// P2: Arrows move/jump/block, J jab, K kick, L special, Down+K sweep, Up+J uppercut.
// Mouse: click the on-screen buttons (Start, How to Play, Rematch).

export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    jab: 'KeyJ', kick: 'KeyK', special: 'KeyL',
  },
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, inside: false };
    this._onKeyDown = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scale = this.canvas.width / rect.width;
      this.mouse.x = (e.clientX - rect.left) * scale;
      this.mouse.y = (e.clientY - rect.top) * scale;
      this.mouse.inside = true;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
    };
  }

  attach(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  // Per-player view of the raw keys, resolved against facing direction.
  // `facing` is 1 when the fighter looks right, -1 when it looks left.
  player(map, facing) {
    const held = (code) => this.down.has(code);
    const hit = (code) => this.pressed.has(code);
    const forward = facing === 1 ? map.right : map.left;
    const back = facing === 1 ? map.left : map.right;
    return {
      forward: held(forward),
      back: held(back),
      jump: hit(map.up),
      block: held(map.down),
      crouch: held(map.down),
      jab: hit(map.jab),
      kick: hit(map.kick),
      special: hit(map.special),
      anyAttack: hit(map.jab) || hit(map.kick) || hit(map.special),
    };
  }

  anyKeyPressed() {
    return this.pressed.size > 0;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
