/**
 * Custom GLSL Hologram Shader (Fresnel edge glow + scanlines + subtle CRT shimmer
 * + real-time voice amplitude pulse). Strictly respects uReducedMotion.
 */
export const hologramVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform float uReducedMotion;

  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying float vDisplacement;

  void main() {
    vUv = uv;
    float motionFactor = 1.0 - uReducedMotion;
    float wave = sin(position.y * 8.0 + uTime * 2.2) * cos(position.x * 8.0 - uTime * 1.4);
    float disp = wave * (0.015 + uAudioLevel * 0.14) * motionFactor;
    vDisplacement = disp;

    vec3 displaced = position + normal * disp;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const hologramFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform float uReducedMotion;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;

  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying float vDisplacement;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.4);

    float motionFactor = 1.0 - uReducedMotion;
    // Slow scanline drift (well below 3Hz WCAG flash threshold)
    float scanline = 0.88 + 0.12 * sin(vUv.y * 90.0 - uTime * 3.0 * motionFactor);
    // Gentle CRT brightness shimmer (<= 4% variance)
    float flicker = 1.0 - (0.03 * motionFactor) * (0.5 + 0.5 * sin(uTime * 1.7));

    float mixFactor = clamp(fresnel + uAudioLevel * 0.5 + vDisplacement * 3.0, 0.0, 1.0);
    vec3 color = mix(uPrimaryColor, uSecondaryColor, mixFactor * 0.35);
    color *= (0.55 + fresnel * 1.45 + uAudioLevel * 0.9) * scanline * flicker;

    float alpha = clamp(0.28 + fresnel * 0.68 + uAudioLevel * 0.2, 0.0, 0.96);
    gl_FragColor = vec4(color, alpha);
  }
`;
