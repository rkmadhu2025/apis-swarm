import { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, MeshDistortMaterial, MeshWobbleMaterial, Sphere, Torus, Icosahedron, Octahedron } from "@react-three/drei";
import * as THREE from "three";

// Aurora color palette for transitions
const AURORA_COLORS = [
  "#00f5d4", // Cyan
  "#7b61ff", // Purple
  "#00bbf9", // Blue
  "#f72585", // Pink
  "#4cc9f0", // Light blue
  "#f5a623", // Orange
  "#10b981", // Emerald
  "#8b5cf6", // Violet
];

// Global mouse state for sharing between components
const mouseState = { x: 0, y: 0 };

function MouseTracker() {
  const { viewport } = useThree();
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseState.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseState.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);
  
  return null;
}

function FloatingShape({ 
  position, 
  shape, 
  color, 
  size = 1, 
  speed = 1,
  distort = 0.3,
  floatIntensity = 1,
  rotationIntensity = 0.5,
  mouseInfluence = 0.5
}: {
  position: [number, number, number];
  shape: "sphere" | "torus" | "icosahedron" | "octahedron";
  color: string;
  size?: number;
  speed?: number;
  distort?: number;
  floatIntensity?: number;
  rotationIntensity?: number;
  mouseInfluence?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const originalPosition = useRef(new THREE.Vector3(...position));
  const currentPosition = useRef(new THREE.Vector3(...position));
  const targetPosition = useRef(new THREE.Vector3(...position));
  
  // Click animation state
  const [isClicked, setIsClicked] = useState(false);
  const clickTime = useRef(0);
  const currentScale = useRef(1);
  
  // Color transition state
  const [colorIndex, setColorIndex] = useState(() => 
    AURORA_COLORS.indexOf(color) >= 0 ? AURORA_COLORS.indexOf(color) : 0
  );
  const currentColor = useRef(new THREE.Color(color));
  const targetColor = useRef(new THREE.Color(color));
  const isTransitioning = useRef(false);

  const handleClick = () => {
    setIsClicked(true);
    clickTime.current = 0;
    
    // Cycle to next aurora color
    const nextIndex = (colorIndex + 1) % AURORA_COLORS.length;
    setColorIndex(nextIndex);
    targetColor.current.set(AURORA_COLORS[nextIndex]);
    isTransitioning.current = true;
  };

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Rotate based on time
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.1 * speed;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.15 * speed;
      
      // Smooth color transition
      if (isTransitioning.current) {
        currentColor.current.lerp(targetColor.current, 0.08);
        
        // Update material color
        const material = meshRef.current.material as THREE.MeshStandardMaterial;
        if (material && material.color) {
          material.color.copy(currentColor.current);
        }
        
        // Check if transition is complete
        const colorDistance = currentColor.current.getHex() - targetColor.current.getHex();
        if (Math.abs(colorDistance) < 100) {
          isTransitioning.current = false;
          currentColor.current.copy(targetColor.current);
        }
      }
    }
    
    if (groupRef.current) {
      // Calculate mouse influence on position
      const mouseOffsetX = mouseState.x * mouseInfluence * 2;
      const mouseOffsetY = mouseState.y * mouseInfluence * 1.5;
      
      // Set target position with mouse influence
      targetPosition.current.set(
        originalPosition.current.x + mouseOffsetX,
        originalPosition.current.y + mouseOffsetY,
        originalPosition.current.z
      );
      
      // Smooth lerp to target position
      currentPosition.current.lerp(targetPosition.current, 0.05);
      
      groupRef.current.position.copy(currentPosition.current);
      
      // Add subtle rotation based on mouse
      groupRef.current.rotation.x = mouseState.y * 0.1 * mouseInfluence;
      groupRef.current.rotation.y = mouseState.x * 0.1 * mouseInfluence;
      
      // Click pulse animation
      if (isClicked) {
        clickTime.current += delta;
        
        // Pulse animation: quick scale up then bounce back
        const pulseProgress = clickTime.current * 4; // Speed of animation
        
        if (pulseProgress < Math.PI * 2) {
          // Elastic pulse effect
          const elasticScale = 1 + Math.sin(pulseProgress) * 0.4 * Math.exp(-pulseProgress * 0.3);
          currentScale.current = elasticScale;
          groupRef.current.scale.setScalar(currentScale.current);
        } else {
          // Animation complete
          setIsClicked(false);
          currentScale.current = 1;
          groupRef.current.scale.setScalar(1);
        }
      }
    }
  });

  const renderShape = () => {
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
  };

  return (
    <Float
      speed={speed}
      rotationIntensity={rotationIntensity}
      floatIntensity={floatIntensity}
    >
      <group 
        ref={groupRef} 
        onClick={handleClick}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        {renderShape()}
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
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02 + mouseState.x * 0.1;
      particlesRef.current.rotation.x = mouseState.y * 0.05;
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
      {/* Mouse tracker */}
      <MouseTracker />
      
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
        mouseInfluence={0.8}
      />
      
      <FloatingShape
        position={[4, -0.5, -3]}
        shape="torus"
        color="#7b61ff"
        size={0.6}
        speed={1.2}
        floatIntensity={1.2}
        rotationIntensity={0.8}
        mouseInfluence={0.6}
      />
      
      <FloatingShape
        position={[-2.5, -1.5, -1]}
        shape="icosahedron"
        color="#00bbf9"
        size={0.5}
        speed={0.6}
        floatIntensity={2}
        rotationIntensity={0.3}
        mouseInfluence={1.0}
      />
      
      <FloatingShape
        position={[3, 2, -4]}
        shape="octahedron"
        color="#f72585"
        size={0.4}
        speed={1}
        floatIntensity={1.8}
        rotationIntensity={0.6}
        mouseInfluence={0.4}
      />
      
      <FloatingShape
        position={[0, -2, -2]}
        shape="sphere"
        color="#4cc9f0"
        size={0.35}
        speed={1.4}
        distort={0.2}
        floatIntensity={1.3}
        mouseInfluence={0.7}
      />
      
      <FloatingShape
        position={[-3.5, 0, -3]}
        shape="octahedron"
        color="#f5a623"
        size={0.3}
        speed={0.9}
        floatIntensity={1.6}
        rotationIntensity={0.4}
        mouseInfluence={0.9}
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
