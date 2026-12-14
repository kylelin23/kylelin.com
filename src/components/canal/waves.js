// Rolling swell for the open sea, added to the vertex shader. The plane lies flat,
// so its local xy is the sea surface and +z is up. Waves fade out near the city
// (radius 12.5 to 20) so they never wash over the walls, gate or docks.
export const WAVE_HEIGHT = 0.3

// The same wave in JavaScript, so things floating on the sea can ride it.
// x and z are world coordinates; t is the clock's elapsed time.
export function seaHeight(x, z, t) {
  // The sea plane is laid flat, so its local y is world -z
  const px = x
  const py = -z
  const r = Math.hypot(px, py)
  const k = Math.min(1, Math.max(0, (r - 12.5) / 7.5))
  const calm = k * k * (3 - 2 * k)
  const h =
    Math.sin(px * 0.7 + t * 1.3) * 0.5 + Math.sin(py * 0.55 - t * 1.0) * 0.35 + Math.sin((px + py) * 1.1 + t * 2.0) * 0.2
  return h * WAVE_HEIGHT * calm
}

export const WAVE_GLSL = /* glsl */ `
  uniform float uTime;
  const float WAVE_HEIGHT = ${WAVE_HEIGHT.toFixed(2)};
  float waveHeight(vec2 p) {
    float calm = smoothstep(12.5, 20.0, length(p));
    float h = sin(p.x * 0.7 + uTime * 1.3) * 0.5
            + sin(p.y * 0.55 - uTime * 1.0) * 0.35
            + sin((p.x + p.y) * 1.1 + uTime * 2.0) * 0.2;
    return h * WAVE_HEIGHT * calm;
  }
`
