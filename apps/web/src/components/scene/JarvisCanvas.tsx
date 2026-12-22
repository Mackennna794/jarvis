import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer } from '@react-three/postprocessing';
import { Vector2 } from 'three';
import { useJarvisStore } from '../../stores/jarvis-store.js';
import { ErrorBoundary } from '../a11y/ErrorBoundary.js';
import { WebGLFallback } from '../a11y/WebGLFallback.js';
import { ArcCore } from './ArcCore.js';
import { HologramRings } from './HologramRings.js';
import { ParticleField } from './ParticleField.js';

const ABERRATION_OFFSET = new Vector2(0.00045, 0.00045);

export function JarvisCanvas() {
  const calmMode = useJarvisStore(s => s.calmMode);
  const assistantState = useJarvisStore(s => s.assistantState);
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return <WebGLFallback reason="WebGL context was lost; displaying 2D holographic fallback." />;
  }

  return (
    <ErrorBoundary label="jarvis-3d-canvas" fallback={<WebGLFallback />}>
      <div className="h-full w-full" aria-hidden="true">
        <Canvas
          camera={{ position: [0, 0, 6.2], fov: 48, near: 0.1, far: 100 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          dpr={[1, 2]}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
          }}
        >
          <ambientLight intensity={0.35} />
          <directionalLight position={[4, 6, 5]} intensity={1.4} color="#5CF0FF" />
          <directionalLight position={[-4, -3, -2]} intensity={0.65} color="#FFB020" />

          <Suspense fallback={null}>
            <ArcCore calmMode={calmMode} isGreeting={assistantState === 'greeting'} />
            <HologramRings calmMode={calmMode} />
            <ParticleField calmMode={calmMode} />
            {!calmMode && (
              <EffectComposer multisampling={0}>
                <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.78} />
                <ChromaticAberration
                  offset={ABERRATION_OFFSET}
                  radialModulation={false}
                  modulationOffset={0.15}
                />
              </EffectComposer>
            )}
          </Suspense>

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate={!calmMode}
            autoRotateSpeed={0.35}
          />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
