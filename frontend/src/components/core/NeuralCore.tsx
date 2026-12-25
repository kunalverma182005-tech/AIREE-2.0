import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CoreState } from '../../types/airee';

interface NeuralCoreProps {
  state: CoreState;
  size?: 'hero' | 'compact';
  performanceMode?: 'eco' | 'balanced' | 'quality';
  reducedMotion?: boolean;
  className?: string;
}

interface StatePalette {
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  glowCss: string;
  speed: number;
  distortion: number;
  ringSpeed: number;
  pulseSpeed: number;
  particleOpacity: number;
}

export const CORE_STATE_META: Record<CoreState, StatePalette> = {
  idle: {
    label: 'Standby · Ready',
    primary: '#38bdf8',
    secondary: '#4f46e5',
    accent: '#818cf8',
    glowCss: 'rgba(56, 189, 248, 0.22)',
    speed: 0.35,
    distortion: 0.14,
    ringSpeed: 0.22,
    pulseSpeed: 1.0,
    particleOpacity: 0.62,
  },
  processing: {
    label: 'Processing Context',
    primary: '#60a5fa',
    secondary: '#7c3aed',
    accent: '#c4b5fd',
    glowCss: 'rgba(139, 92, 246, 0.32)',
    speed: 0.85,
    distortion: 0.24,
    ringSpeed: 0.65,
    pulseSpeed: 2.3,
    particleOpacity: 0.82,
  },
  executing: {
    label: 'Executing Agent',
    primary: '#22d3ee',
    secondary: '#3b82f6',
    accent: '#a78bfa',
    glowCss: 'rgba(34, 211, 238, 0.34)',
    speed: 1.25,
    distortion: 0.32,
    ringSpeed: 1.05,
    pulseSpeed: 3.1,
    particleOpacity: 0.92,
  },
  success: {
    label: 'Response Verified',
    primary: '#34d399',
    secondary: '#0ea5e9',
    accent: '#6ee7b7',
    glowCss: 'rgba(52, 211, 153, 0.28)',
    speed: 0.5,
    distortion: 0.11,
    ringSpeed: 0.35,
    pulseSpeed: 1.5,
    particleOpacity: 0.78,
  },
  error: {
    label: 'Fault Detected',
    primary: '#fb7185',
    secondary: '#e11d48',
    accent: '#fda4af',
    glowCss: 'rgba(244, 63, 94, 0.28)',
    speed: 1.1,
    distortion: 0.36,
    ringSpeed: 0.8,
    pulseSpeed: 4.0,
    particleOpacity: 0.72,
  },
};

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDistortion;
  uniform float uPulse;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  // Compact smooth harmonic displacement for high FPS on mid-range GPUs
  float waveField(vec3 p, float t) {
    float w1 = sin(p.x * 2.7 + t * 1.15) * cos(p.y * 2.4 - t * 0.9);
    float w2 = sin(p.z * 3.1 - t * 1.35) * cos(p.x * 2.0 + t * 0.7);
    float w3 = sin((p.x + p.y + p.z) * 2.2 + t * 1.6);
    return (w1 * 0.45 + w2 * 0.35 + w3 * 0.2);
  }

  void main() {
    float d = waveField(position, uTime) * uDistortion;
    float breath = sin(uTime * uPulse) * 0.032;
    vDisplacement = d;
    vec3 displaced = position + normal * (d + breath);
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uAccent;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisplacement;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    // Subtle energy vein banding
    float band = 0.5 + 0.5 * sin(vWorldPos.y * 7.5 - uTime * 1.8 + vDisplacement * 9.0);
    float ridge = smoothstep(0.55, 0.98, band);

    vec3 baseColor = mix(uSecondary * 0.22, uPrimary * 0.72, ndotv * 0.7 + vDisplacement * 1.4);
    vec3 filament = mix(uPrimary, uAccent, ridge) * ridge * 0.65;
    vec3 rimGlow = mix(uPrimary, uAccent, 0.35) * fresnel * 1.45;

    vec3 finalColor = baseColor + filament + rimGlow;
    float alpha = clamp(0.46 + fresnel * 0.52 + ridge * 0.14, 0.38, 0.96);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function EnergySphereAssembly({
  state,
  performanceMode,
  reducedMotion,
}: {
  state: CoreState;
  performanceMode: 'eco' | 'balanced' | 'quality';
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const ring3Ref = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const palette = CORE_STATE_META[state];
  const colorTargetPrimary = useMemo(() => new THREE.Color(), []);
  const colorTargetSecondary = useMemo(() => new THREE.Color(), []);
  const colorTargetAccent = useMemo(() => new THREE.Color(), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDistortion: { value: palette.distortion },
      uPulse: { value: palette.pulseSpeed },
      uPrimary: { value: new THREE.Color(palette.primary) },
      uSecondary: { value: new THREE.Color(palette.secondary) },
      uAccent: { value: new THREE.Color(palette.accent) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const segments = performanceMode === 'eco' ? 36 : performanceMode === 'quality' ? 64 : 48;
  const particleCount = performanceMode === 'eco' ? 240 : performanceMode === 'quality' ? 760 : 460;

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.68 + Math.random() * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.78;
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [particleCount]);

  const innerMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ring1MatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ring2MatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ring3MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pointsMatRef = useRef<THREE.PointsMaterial>(null);
  const pointLightRef = useRef<THREE.PointLight>(null);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const motionFactor = reducedMotion ? 0.18 : 1;

    uniforms.uTime.value += delta * palette.speed * motionFactor;
    uniforms.uDistortion.value = THREE.MathUtils.lerp(
      uniforms.uDistortion.value,
      reducedMotion ? palette.distortion * 0.35 : palette.distortion,
      delta * 3
    );
    uniforms.uPulse.value = THREE.MathUtils.lerp(
      uniforms.uPulse.value,
      palette.pulseSpeed,
      delta * 3
    );

    colorTargetPrimary.set(palette.primary);
    colorTargetSecondary.set(palette.secondary);
    colorTargetAccent.set(palette.accent);

    uniforms.uPrimary.value.lerp(colorTargetPrimary, delta * 3.5);
    uniforms.uSecondary.value.lerp(colorTargetSecondary, delta * 3.5);
    uniforms.uAccent.value.lerp(colorTargetAccent, delta * 3.5);

    if (innerMatRef.current) {
      innerMatRef.current.emissive.lerp(colorTargetPrimary, delta * 3.5);
      innerMatRef.current.color.lerp(colorTargetSecondary, delta * 3.5);
    }
    if (ring1MatRef.current) {
      ring1MatRef.current.color.lerp(colorTargetPrimary, delta * 3.5);
      ring1MatRef.current.emissive.lerp(colorTargetPrimary, delta * 3.5);
    }
    if (ring2MatRef.current) {
      ring2MatRef.current.color.lerp(colorTargetAccent, delta * 3.5);
      ring2MatRef.current.emissive.lerp(colorTargetSecondary, delta * 3.5);
    }
    if (ring3MatRef.current) {
      ring3MatRef.current.color.lerp(colorTargetPrimary, delta * 3.5);
    }
    if (pointsMatRef.current) {
      pointsMatRef.current.color.lerp(colorTargetAccent, delta * 3.5);
      pointsMatRef.current.opacity = THREE.MathUtils.lerp(
        pointsMatRef.current.opacity,
        palette.particleOpacity,
        delta * 2.5
      );
    }
    if (pointLightRef.current) {
      pointLightRef.current.color.lerp(colorTargetPrimary, delta * 3.5);
    }

    const rSpeed = palette.ringSpeed * motionFactor;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14 * motionFactor;
      const t = uniforms.uTime.value;
      const errorShake = state === 'error' && !reducedMotion ? Math.sin(t * 18) * 0.015 : 0;
      groupRef.current.position.y = Math.sin(t * 0.9) * 0.06 + errorShake;
    }

    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.25 * motionFactor;
      innerRef.current.rotation.x += delta * 0.12 * motionFactor;
      const scalePulse = 1 + Math.sin(uniforms.uTime.value * 1.9) * 0.045;
      innerRef.current.scale.setScalar(scalePulse);
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * rSpeed * 0.72;
      ring1Ref.current.rotation.x += delta * rSpeed * 0.18;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= delta * rSpeed * 0.85;
      ring2Ref.current.rotation.z -= delta * rSpeed * 0.25;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x -= delta * rSpeed * 0.55;
      ring3Ref.current.rotation.y += delta * rSpeed * 0.4;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.055 * (1 + palette.ringSpeed * 0.35) * motionFactor;
    }
  });

  return (
    <group ref={groupRef}>
      <pointLight ref={pointLightRef} position={[0, 0, 0]} intensity={2.4} distance={6.5} color={palette.primary} />

      {/* Dense neural nucleus */}
      <mesh ref={innerRef}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial
          ref={innerMatRef}
          color={palette.secondary}
          emissive={palette.primary}
          emissiveIntensity={1.6}
          roughness={0.22}
          metalness={0.8}
          wireframe
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Luminous core heart */}
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshBasicMaterial color={palette.primary} transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Primary GLSL animated neural energy sphere */}
      <mesh>
        <sphereGeometry args={[1.08, segments, segments]} />
        <shaderMaterial
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Outer subtle geodesic lattice */}
      <mesh>
        <icosahedronGeometry args={[1.24, 2]} />
        <meshBasicMaterial
          color={palette.accent}
          wireframe
          transparent
          opacity={0.07}
          depthWrite={false}
        />
      </mesh>

      {/* Orbital Ring 1 — primary precision gyro */}
      <group ref={ring1Ref} rotation={[Math.PI * 0.36, 0.25, 0]}>
        <mesh>
          <torusGeometry args={[1.52, 0.011, 12, 96]} />
          <meshStandardMaterial
            ref={ring1MatRef}
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={1.35}
            metalness={0.85}
            roughness={0.2}
            transparent
            opacity={0.72}
          />
        </mesh>
        <mesh position={[1.52, 0, 0]}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
        <mesh position={[-1.52, 0, 0]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>
      </group>

      {/* Orbital Ring 2 — secondary angled ring */}
      <group ref={ring2Ref} rotation={[-Math.PI * 0.28, -0.5, 0.4]}>
        <mesh>
          <torusGeometry args={[1.76, 0.0085, 10, 96]} />
          <meshStandardMaterial
            ref={ring2MatRef}
            color={palette.accent}
            emissive={palette.secondary}
            emissiveIntensity={1.1}
            metalness={0.8}
            roughness={0.28}
            transparent
            opacity={0.55}
          />
        </mesh>
        <mesh position={[0, 1.76, 0]}>
          <sphereGeometry args={[0.036, 12, 12]} />
          <meshBasicMaterial color="#ddd6fe" />
        </mesh>
      </group>

      {/* Orbital Ring 3 — fine outer telemetry arc */}
      <group ref={ring3Ref} rotation={[Math.PI * 0.5, 0.15, 0.3]}>
        <mesh>
          <torusGeometry args={[2.02, 0.005, 8, 96, Math.PI * 1.4]} />
          <meshBasicMaterial
            ref={ring3MatRef}
            color={palette.primary}
            transparent
            opacity={0.34}
          />
        </mesh>
      </group>

      {/* Ambient neural particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={pointsMatRef}
          color={palette.accent}
          size={performanceMode === 'eco' ? 0.028 : 0.024}
          transparent
          opacity={palette.particleOpacity}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully degrade to CSS neural core if WebGL crashes
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CssCoreFallback({ state }: { state: CoreState }) {
  const palette = CORE_STATE_META[state];
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div
        className="absolute h-52 w-52 rounded-full blur-2xl animate-core-halo"
        style={{ background: palette.glowCss }}
      />
      <div
        className="relative h-40 w-40 rounded-full border"
        style={{
          borderColor: `${palette.primary}66`,
          boxShadow: `inset 0 0 42px ${palette.glowCss}, 0 0 48px ${palette.glowCss}`,
          background: `radial-gradient(circle at 38% 35%, ${palette.primary}55, ${palette.secondary}28 52%, transparent 74%)`,
        }}
      >
        <div
          className="absolute -inset-5 rounded-full border border-dashed animate-orbit-slow"
          style={{ borderColor: `${palette.accent}55` }}
        />
        <div
          className="absolute -inset-9 rounded-full border"
          style={{ borderColor: `${palette.primary}25` }}
        />
      </div>
    </div>
  );
}

export function NeuralCore({
  state,
  size = 'hero',
  performanceMode = 'balanced',
  reducedMotion = false,
  className = '',
}: NeuralCoreProps) {
  const [webglReady, setWebglReady] = useState(true);
  const palette = CORE_STATE_META[state];

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  const dpr: number | [number, number] =
    performanceMode === 'eco' ? 1 : performanceMode === 'quality' ? [1, 2] : [1, 1.5];

  const heightClass = size === 'compact' ? 'h-48 sm:h-56' : 'h-[320px] sm:h-[380px] lg:h-[420px]';

  return (
    <div className={`relative w-full ${heightClass} ${className}`}>
      {/* Soft optical bloom behind WebGL canvas */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-700"
        style={{
          width: size === 'compact' ? '150px' : '270px',
          height: size === 'compact' ? '150px' : '270px',
          background: `radial-gradient(circle, ${palette.glowCss} 0%, transparent 72%)`,
        }}
      />

      {webglReady ? (
        <WebGLErrorBoundary fallback={<CssCoreFallback state={state} />}>
          <Canvas
            dpr={dpr}
            camera={{ position: [0, 0, size === 'compact' ? 5.1 : 4.7], fov: 44 }}
            gl={{
              antialias: performanceMode !== 'eco',
              alpha: true,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglReady(false);
              });
            }}
            className="h-full w-full"
          >
            <ambientLight intensity={0.45} />
            <directionalLight position={[4, 4, 5]} intensity={1.1} color="#e0f2fe" />
            <directionalLight position={[-4, -2, -4]} intensity={0.6} color="#818cf8" />
            <EnergySphereAssembly
              state={state}
              performanceMode={performanceMode}
              reducedMotion={reducedMotion}
            />
          </Canvas>
        </WebGLErrorBoundary>
      ) : (
        <CssCoreFallback state={state} />
      )}
    </div>
  );
}
