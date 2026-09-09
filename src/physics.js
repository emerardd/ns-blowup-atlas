// Normalized asymptotic scales; coefficients are one, not a numerical NS solution.
export function scales(exponent, h = .006) {
  const tau = 10 ** -exponent;
  const radius = tau ** .5;
  const length = tau ** (.5 - h);
  const speed = tau ** (-.5 - h);
  const volume = radius ** 2 * length;
  return { tau, radius, length, speed, volume, energy: speed ** 2 * volume };
}

// A teaching pulse: zero endpoints, one growth/decay cycle, stronger damping
// suppresses late amplitude. This is not the paper's constructed wave profile.
export function pulseAt(v, viscosity) {
  const amplitude = Math.sin(Math.PI * v) ** 2 * Math.exp(-viscosity * v * v);
  return { amplitude, flux: amplitude ** 2 / 2, wavelength: 1 / (1 + 5 * v) };
}

// Signed scalar analogy for cancellation. None of these are measured PDE terms.
export function balanceAt(k, strength) {
  const residual = .4 * 10 ** (-3 * k);
  return { transport: strength, viscosity: -.62 * strength, pressure: -.38 * strength + residual, residual };
}
