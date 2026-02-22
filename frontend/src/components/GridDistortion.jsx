import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

const DistortionMesh = ({ imageSrc, grid, mouse, strength, relaxation }) => {
    const mesh = useRef();
    const texture = useTexture(imageSrc);
    const { viewport } = useThree();

    // Mouse position ref to track smooth movement
    const mousePos = useRef({ x: 0, y: 0 });
    const targetMouse = useRef({ x: 0, y: 0 });

    const uniforms = useMemo(
        () => ({
            uTexture: { value: texture },
            uMouse: { value: new THREE.Vector2(0, 0) },
            uStrength: { value: strength },
            uTime: { value: 0 },
            uResolution: { value: new THREE.Vector2(viewport.width, viewport.height) }
        }),
        [texture, strength, viewport]
    );

    useEffect(() => {
        const handleMouseMove = (e) => {
            // Normalize mouse to -1 to 1
            const x = (e.clientX / window.innerWidth) * 2 - 1;
            const y = -(e.clientY / window.innerHeight) * 2 + 1;
            targetMouse.current = { x, y };
        };
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    useFrame((state) => {
        // Smooth mouse movement (relaxation)
        mousePos.current.x += (targetMouse.current.x - mousePos.current.x) * (1 - relaxation);
        mousePos.current.y += (targetMouse.current.y - mousePos.current.y) * (1 - relaxation);

        if (mesh.current) {
            mesh.current.material.uniforms.uMouse.value.set(mousePos.current.x, mousePos.current.y);
            mesh.current.material.uniforms.uTime.value = state.clock.getElapsedTime();
        }
    });

    // Vertex Shader
    const vertexShader = `
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uStrength;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 pos = position;

      float d = distance(pos.xy, uMouse * 0.8); // Adjusted sensitivity
      float influence = 1.0 - smoothstep(0.0, 0.4, d);
      
      // Distort XY (Repulse)
      vec2 dir = normalize(pos.xy - uMouse * 0.8);
      if (d < 0.4) {
          pos.xy += dir * influence * uStrength;
          pos.z += influence * uStrength * 0.5;
      }
      
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

    // Fragment Shader
    const fragmentShader = `
    uniform sampler2D uTexture;
    varying vec2 vUv;

    void main() {
      // Simple texture mapping
      vec4 color = texture2D(uTexture, vUv);
      gl_FragColor = color;
    }
  `;

    // Update geometry args when grid changes
    // Scaling mesh to cover viewport or image aspect ratio would be ideal, 
    // but for now fill container. User wraps it in fixed height div.

    const width = viewport.width;
    const height = viewport.height;

    return (
        <mesh ref={mesh} position={[0, 0, 0]} scale={[width, height, 1]}>
            <planeGeometry args={[1, 1, grid, grid]} />
            <shaderMaterial
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                wireframe={false} // Set to true to see grid if needed
            />
        </mesh>
    );
};

const GridDistortion = ({
    imageSrc,
    grid = 15,
    mouse = 0.1,
    strength = 0.4, // Increased default strength
    relaxation = 0.9,
    containerStyle
}) => {
    return (
        <div style={{ width: '100%', height: '100%', ...containerStyle }}>
            <Canvas camera={{ position: [0, 0, 2] }}>
                <DistortionMesh
                    imageSrc={imageSrc}
                    grid={grid}
                    mouse={mouse}
                    strength={strength}
                    relaxation={relaxation}
                />
            </Canvas>
        </div>
    );
};

// ... inside shader string ...
const vertexShader = `
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uStrength;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 pos = position;
      
      // Calculate distance from mouse to current vertex (in normalized screen space)
      // Standard plane ranges from -0.5 to 0.5. Mouse is roughly -1 to 1?
      // No, we normalized mouse to fit aspect ratio in JS, but let's assume raw 
      // proximity for now.
      
      float dx = pos.x - uMouse.x * 0.5; // Scale mouse to match plane coords 
      float dy = pos.y - uMouse.y * 0.5;
      float d = sqrt(dx*dx + dy*dy);

      // Repulsion effect
      float influence = 1.0 - smoothstep(0.0, 0.5, d); // 0.5 is interaction radius
      
      // Move vertices away from mouse in XY plane
      if (d < 0.5 && d > 0.0) {
         pos.x += (dx / d) * influence * uStrength;
         pos.y += (dy / d) * influence * uStrength;
         
         // Also add some Z ripple for depth
         pos.z += influence * uStrength * 0.5; 
      }
      
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

export default GridDistortion;
