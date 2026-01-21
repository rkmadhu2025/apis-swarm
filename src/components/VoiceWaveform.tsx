// Vapi-inspired real-time audio waveform visualization
import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface VoiceWaveformProps {
  audioData?: Uint8Array;
  isActive?: boolean;
  variant?: "bars" | "wave" | "circle";
  className?: string;
  color?: "primary" | "accent" | "cyan";
  size?: "sm" | "md" | "lg";
}

export function VoiceWaveform({
  audioData,
  isActive = false,
  variant = "bars",
  className,
  color = "primary",
  size = "md"
}: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  
  const sizeConfig = {
    sm: { width: 80, height: 32, barWidth: 2, gap: 1 },
    md: { width: 120, height: 48, barWidth: 3, gap: 2 },
    lg: { width: 200, height: 80, barWidth: 4, gap: 3 }
  };
  
  const colorConfig = {
    primary: { main: "22, 204, 143", glow: "160, 84%, 45%" },
    accent: { main: "0, 194, 219", glow: "185, 85%, 50%" },
    cyan: { main: "0, 194, 219", glow: "185, 85%, 50%" }
  };
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    const { width, height, barWidth, gap } = sizeConfig[size];
    const colors = colorConfig[color];
    
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      
      if (variant === "bars") {
        const numBars = Math.floor(width / (barWidth + gap));
        
        for (let i = 0; i < numBars; i++) {
          let barHeight: number;
          
          if (audioData && audioData.length > 0 && isActive) {
            const dataIndex = Math.floor((i / numBars) * audioData.length);
            barHeight = (audioData[dataIndex] / 255) * height * 0.9;
          } else if (isActive) {
            // Idle animation
            const time = Date.now() / 1000;
            barHeight = (Math.sin(time * 2 + i * 0.3) * 0.3 + 0.4) * height * 0.5;
          } else {
            barHeight = height * 0.1;
          }
          
          barHeight = Math.max(barHeight, 4);
          
          const x = i * (barWidth + gap);
          const y = (height - barHeight) / 2;
          
          // Gradient bar
          const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
          gradient.addColorStop(0, `rgba(${colors.main}, ${isActive ? 1 : 0.4})`);
          gradient.addColorStop(1, `rgba(${colors.main}, ${isActive ? 0.6 : 0.2})`);
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
          ctx.fill();
          
          // Glow effect when active
          if (isActive && barHeight > height * 0.3) {
            ctx.shadowColor = `hsl(${colors.glow})`;
            ctx.shadowBlur = 8;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      } else if (variant === "wave") {
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        
        const points = 50;
        for (let i = 0; i <= points; i++) {
          const x = (i / points) * width;
          let y = height / 2;
          
          if (audioData && audioData.length > 0 && isActive) {
            const dataIndex = Math.floor((i / points) * audioData.length);
            const amplitude = (audioData[dataIndex] / 255) * height * 0.4;
            y = height / 2 + Math.sin((i / points) * Math.PI * 4) * amplitude;
          } else if (isActive) {
            const time = Date.now() / 1000;
            y = height / 2 + Math.sin(time * 3 + i * 0.2) * height * 0.15;
          }
          
          ctx.lineTo(x, y);
        }
        
        ctx.strokeStyle = `rgba(${colors.main}, ${isActive ? 0.8 : 0.3})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        if (isActive) {
          ctx.shadowColor = `hsl(${colors.glow})`;
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      } else if (variant === "circle") {
        const centerX = width / 2;
        const centerY = height / 2;
        const baseRadius = Math.min(width, height) * 0.35;
        
        const segments = 32;
        ctx.beginPath();
        
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * Math.PI * 2;
          let radius = baseRadius;
          
          if (audioData && audioData.length > 0 && isActive) {
            const dataIndex = Math.floor((i / segments) * audioData.length);
            radius = baseRadius + (audioData[dataIndex] / 255) * baseRadius * 0.5;
          } else if (isActive) {
            const time = Date.now() / 1000;
            radius = baseRadius + Math.sin(time * 3 + i * 0.3) * baseRadius * 0.1;
          }
          
          const x = centerX + Math.cos(angle) * radius;
          const y = centerY + Math.sin(angle) * radius;
          
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        
        ctx.closePath();
        ctx.strokeStyle = `rgba(${colors.main}, ${isActive ? 0.8 : 0.3})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Inner fill
        ctx.fillStyle = `rgba(${colors.main}, ${isActive ? 0.1 : 0.05})`;
        ctx.fill();
        
        if (isActive) {
          ctx.shadowColor = `hsl(${colors.glow})`;
          ctx.shadowBlur = 15;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      
      animationRef.current = requestAnimationFrame(draw);
    };
    
    draw();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [audioData, isActive, variant, color, size]);
  
  const { width, height } = sizeConfig[size];
  
  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={cn("", className)}
    />
  );
}
