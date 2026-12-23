import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function HologramRings({ calmMode }: { calmMode: boolean }) {
  const outerRef = useRef<THREE.Mesh>(null);
  const midRef = useRef<THREE.Mesh>(null);
  const accentRef = useRef<THREE.Mesh>(null);

  const outerGeo = useMemo(() => new THREE.TorusGeometry(2.05, 0.012, 16, 128), []);
  const midGeo = useMemo(() => new THREE.TorusGeometry(1.68, 0.016, 12, 96, Math.PI * 1.5), []);
  const accentGeo = useMemo(
    () => new THREE.TorusGeometry(2.38, 0.008, 12, 128, Math.PI * 0.85),
    []
  );

  const cyanMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#00E5FF',
        transparent: true,
        opacity: 0.42
      }),
    []
  );

  const amberMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFB020',
        transparent: true,
        opacity: 0.55
      }),
    []
  );

  useEffect(() => {
    return () => {
      outerGeo.dispose();
      midGeo.dispose();
      accentGeo.dispose();
      cyanMat.dispose();
      amberMat.dispose();
    };
  }, [outerGeo, midGeo, accentGeo, cyanMat, amberMat]);

  useFrame((_, delta) => {
    if (calmMode) return;
    const dt = Math.min(delta, 0.05);
    if (outerRef.current) {
      outerRef.current.rotation.z += dt * 0.14;
      outerRef.current.rotation.x = Math.PI * 0.36;
    }
    if (midRef.current) {
      midRef.current.rotation.y -= dt * 0.24;
      midRef.current.rotation.z -= dt * 0.1;
    }
    if (accentRef.current) {
      accentRef.current.rotation.z -= dt * 0.09;
      accentRef.current.rotation.x = -Math.PI * 0.28;
    }
  });

  return (
    <group name="hologram-rings">
      <mesh ref={outerRef} geometry={outerGeo} material={cyanMat} />
      <mesh ref={midRef} geometry={midGeo} material={cyanMat} />
      <mesh ref={accentRef} geometry={accentGeo} material={amberMat} />
    </group>
  );
}
