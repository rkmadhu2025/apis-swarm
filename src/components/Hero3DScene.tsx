import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, MeshWobbleMaterial, Sphere, Torus, Icosahedron, Octahedron } from "@react-three/drei";
import * as THREE from "three";

function FloatingShape({ 
  position, 
  shape, 
  color, 
  size = 1, 
  speed = 1,
  distort = 0.3,
  floatIntensity = 1,
  rotationIntensity = 0.5
}: {
  position: [number, number, number];
  shape: "sphere" | "torus" | "icosahedron" | "octahedron";
  color: string;
  size?: number;
  speed?: number;
  distort?: number;
  floatIntensity?: number;
  rotationIntensity?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.1 * speed;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.15 * speed;
    }
  });

  const ShapeComponent = useMemo(() => {
    switch (shape) {
      case "sphere":
        return (
          <Sphere ref={meshRef} args={[size, 64, 64]}>
            <MeshDistortMaterial
              color={color}
              distort={distort}
              speed={2}
              roughness={0.2}
              metalness={0.8}
              transparent
              opacity={0.8}
            />
          </Sphere>
        );
      case "torus":
        return (
          <Torus ref={meshRef} args={[size, size * 0.4, 32, 64]}>
            <MeshWobbleMaterial
              color={color}
              factor={0.3}
              speed={1}
              roughness={0.3}
              metalness={0.7}
              transparent
              opacity={0.7}
            />
          </Torus>
        );
      case "icosahedron":
        return (
          <Icosahedron ref={meshRef} args={[size, 0]}>
            <meshStandardMaterial
              color={color}
              roughness={0.1}
              metalness={0.9}
              transparent
              opacity={0.85}
              wireframe
            />
          </Icosahedron>
        );
      case "octahedron":
        return (
          <Octahedron ref={meshRef} args={[size, 0]}>
            <meshStandardMaterial
              color={color}
              roughness={0.2}
              metalness={0.8}
              transparent
              opacity={0.75}
            />
          </Octahedron>
        );
      default:
        return null;
    }
  }, [shape, size, color, distort]);

  return (
    <Float
      speed={speed}
      rotationIntensity={rotationIntensity}
      floatIntensity={floatIntensity}
    >
      <group position={position}>
        {ShapeComponent}
      </group>
    </Float>
  );
}

function ParticleField() {
  const particlesRef = useRef<THREE.Points>(null);
  
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < 100; i++) {
      const x = (Math.random() - 0.5) * 20;
      const y = (Math.random() - 0.5) * 10;
      const z = (Math.random() - 0.5) * 10;
      temp.push(x, y, z);
    }
    return new Float32Array(temp);
  }, []);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particles.length / 3}
          array={particles}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        color="#00f5d4"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

function Scene() {
  return (
    <>
      {/* Ambient lighting */}
      <ambientLight intensity={0.3} />
      
      {/* Key lights with aurora colors */}
      <pointLight position={[10, 10, 10]} intensity={1} color="#00f5d4" />
      <pointLight position={[-10, -10, -10]} intensity={0.8} color="#7b61ff" />
      <pointLight position={[0, 10, -10]} intensity={0.6} color="#00bbf9" />
      
      {/* Floating shapes */}
      <FloatingShape
        position={[-4, 1.5, -2]}
        shape="sphere"
        color="#00f5d4"
        size={0.8}
        speed={0.8}
        distort={0.4}
        floatIntensity={1.5}
      />
      
      <FloatingShape
        position={[4, -0.5, -3]}
        shape="torus"
        color="#7b61ff"
        size={0.6}
        speed={1.2}
        floatIntensity={1.2}
        rotationIntensity={0.8}
      />
      
      <FloatingShape
        position={[-2.5, -1.5, -1]}
        shape="icosahedron"
        color="#00bbf9"
        size={0.5}
        speed={0.6}
        floatIntensity={2}
        rotationIntensity={0.3}
      />
      
      <FloatingShape
        position={[3, 2, -4]}
        shape="octahedron"
        color="#f72585"
        size={0.4}
        speed={1}
        floatIntensity={1.8}
        rotationIntensity={0.6}
      />
      
      <FloatingShape
        position={[0, -2, -2]}
        shape="sphere"
        color="#4cc9f0"
        size={0.35}
        speed={1.4}
        distort={0.2}
        floatIntensity={1.3}
      />
      
      <FloatingShape
        position={[-3.5, 0, -3]}
        shape="octahedron"
        color="#f5a623"
        size={0.3}
        speed={0.9}
        floatIntensity={1.6}
        rotationIntensity={0.4}
      />
      
      {/* Particle field */}
      <ParticleField />
    </>
  );
}

export function Hero3DScene() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
