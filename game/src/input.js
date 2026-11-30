// Keyboard + mouse input: movement keys, clicks, build-mode placement.
export function makeInput(canvas) {
  const input = {
    keys: new Set(), mouse: { x: 0, y: 0, clicked: false, down: false },
    pressed: new Set(),
  };
  const scalePoint = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const p = scalePoint(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = scalePoint(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.mouse.down = true; input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  input.consumePressed = function consumePressed(code) {
    if (!input.pressed.has(code)) return false;
    input.pressed.delete(code);
    return true;
  };
  input.consumeClick = function consumeClick() {
    if (!input.mouse.clicked) return null;
    input.mouse.clicked = false;
    return { x: input.mouse.x, y: input.mouse.y };
  };
  input.moveVector = function moveVector() {
    let dx = 0, dy = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
    return { dx, dy };
  };
  input.endFrame = function endFrame() { input.pressed.clear(); };
  return input;
}
