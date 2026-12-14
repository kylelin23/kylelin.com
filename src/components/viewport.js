// Fitting the scene to tall, narrow screens like phones held upright.
//
// The camera's field of view is set vertically, so on a portrait screen the
// sides get cut off. There we widen the view a little and pull the overview
// camera back, so the whole city still fits across the screen.

const BASE_FOV = 45

// Vertical field of view for a screen shape (width / height)
export function fovFor(aspect) {
  if (aspect >= 1) return BASE_FOV
  // Aim for about 40° across, but never wider than 70° top to bottom
  const fov = (2 * Math.atan(Math.tan((20 * Math.PI) / 180) / aspect) * 180) / Math.PI
  return Math.min(70, Math.max(BASE_FOV, fov))
}

// How much farther back the overview camera sits on narrow screens
export function overviewScale(aspect) {
  return aspect < 0.75 ? 1.15 : 1
}

// Phones and tablets: touch is the main way to point
export const isTouchScreen = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
