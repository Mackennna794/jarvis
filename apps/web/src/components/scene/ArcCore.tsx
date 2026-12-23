import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioLevelRef } from '../../services/audio-level.js';
import { hologramFragmentShader, hologramVertexShader } from './shaders/hologramShader.js';

interface ArcCoreProps {
  calmMode: boolean;
  isGreeting: boolean;
}

export function ArcCore({ calmMode, isGreeting }: ArcCoreProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1.12, 6), []);
  const innerGeometry = useMemo(() => new THREE.OctahedronGeometry(0.56, 1), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: hologramVertexShader,
        fragmentShader: hologramFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uAudioLevel: { value: 0 },
          uReducedMotion: { value: 0 },
          uPrimaryColor: { value: new THREE.Color('#00E5FF') },
          uSecondaryColor: { value: new THREE.Color('#FFB020') }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }),
    []
  );

  const innerMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#00E5FF',
        emissive: '#00E5FF',
        emissiveIntensity: 1.4,
        wireframe: true,
        transparent: true,
        opacity: 0.72
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      innerGeometry.dispose();
      material.dispose();
      innerMaterial.dispose();
    };
  }, [geometry, innerGeometry, material, innerMaterial]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const reduced = calmMode ? 1 : 0;
    const simulatedSpeak = audioLevelRef.speaking
      ? 0.38 + Math.sin(state.clock.elapsedTime * 10) * 0.16
      : 0;
    const targetLevel = Math.max(audioLevelRef.level, simulatedSpeak, isGreeting ? 0.48 : 0);

    const uTime = material.uniforms['uTime'];
    const uReduced = material.uniforms['uReducedMotion'];
    const uAudio = material.uniforms['uAudioLevel'];

    if (uTime && !calmMode) uTime.value = Number(uTime.value) + dt;
    if (uReduced) uReduced.value = reduced;
    if (uAudio) {
      uAudio.value = THREE.MathUtils.lerp(Number(uAudio.value), targetLevel, 0.14);
    }

    if (coreRef.current && !calmMode) {
      coreRef.current.rotation.y += dt * 0.18;
      coreRef.current.rotation.x += dt * 0.07;
      const scale = 1 + targetLevel * 0.09;
      coreRef.current.scale.setScalar(THREE.MathUtils.lerp(coreRef.current.scale.x, scale, 0.12));
    }

    if (innerRef.current && !calmMode) {
      innerRef.current.rotation.y -= dt * 0.42;
      innerRef.current.rotation.z += dt * 0.24;
    }

    innerMaterial.emissiveIntensity = isGreeting ? 2.4 : 1.3 + targetLevel * 1.6;
  });

  return (
    <group name="arc-core">
      <mesh ref={coreRef} geometry={geometry} material={material} />
      <mesh ref={innerRef} geometry={innerGeometry} material={innerMaterial} />
    </group>
  );
}
