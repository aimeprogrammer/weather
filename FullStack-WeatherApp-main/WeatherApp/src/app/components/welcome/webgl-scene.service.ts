import { Injectable, NgZone, OnDestroy } from '@angular/core';
import * as THREE from 'three';

export interface ParticleConfig {
  count: number;
  color: number;
  size: number;
  speed: number;
  opacity: number;
}

@Injectable({
  providedIn: 'root'
})
export class WebglSceneService implements OnDestroy {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private particles!: THREE.Points;
  private globe!: THREE.Mesh;
  private clouds!: THREE.Mesh;
  private animationId!: number;
  private mouseX: number = 0;
  private mouseY: number = 0;
  private targetMouseX: number = 0;
  private targetMouseY: number = 0;
  private canvasWidth: number = 0;
  private canvasHeight: number = 0;
  private isInitialized: boolean = false;

  constructor(private ngZone: NgZone) {}

  initScene(canvas: HTMLCanvasElement, width: number, height: number): void {
    this.canvasWidth = width;
    this.canvasHeight = height;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0a0f, 0.002);

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.z = 50;

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    // Create scene elements
    this.createParticleSystem();
    this.createGlobe();
    this.createClouds();
    this.createStarField();

    this.isInitialized = true;
    this.startAnimation();
  }

  private createParticleSystem(): void {
    const particleCount = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    const colorPalette = [
      new THREE.Color(0x00f3ff), // Cyan
      new THREE.Color(0xff00ff), // Magenta
      new THREE.Color(0x39ff14), // Green
      new THREE.Color(0x00cec9),  // Teal
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      
      // Spread particles in a spherical pattern
      const radius = 30 + Math.random() * 70;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      
      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);

      // Random colors from palette
      const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[i3] = color.r;
      colors[i3 + 1] = color.g;
      colors[i3 + 2] = color.b;

      sizes[i] = Math.random() * 2 + 0.5;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Custom shader material for particles
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer?.getPixelRatio() || 1 }
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float uTime;
        uniform float uPixelRatio;
        
        void main() {
          vColor = color;
          vec3 pos = position;
          
          // Animate particles
          pos.y += sin(uTime * 0.5 + position.x * 0.1) * 0.5;
          pos.x += cos(uTime * 0.3 + position.z * 0.1) * 0.3;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * uPixelRatio * (50.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          
          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
          gl_FragColor = vec4(vColor, alpha * 0.6);
        }
      `,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  private createGlobe(): void {
    // Create a stylized globe
    const globeGeometry = new THREE.SphereGeometry(15, 64, 64);
    const globeMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a3a5c,
      emissive: 0x0a1a2e,
      specular: 0x00f3ff,
      shininess: 100,
      transparent: true,
      opacity: 0.8
    });

    this.globe = new THREE.Mesh(globeGeometry, globeMaterial);
    this.globe.position.set(-20, 5, -10);
    this.scene.add(this.globe);

    // Add wireframe overlay
    const wireframeGeometry = new THREE.SphereGeometry(15.1, 32, 32);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00f3ff,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    });
    const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
    this.globe.add(wireframe);
  }

  private createClouds(): void {
    // Create cloud particles around the globe
    const cloudGeometry = new THREE.SphereGeometry(16, 32, 32);
    const cloudMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide
    });

    this.clouds = new THREE.Mesh(cloudGeometry, cloudMaterial);
    this.clouds.position.copy(this.globe.position);
    this.scene.add(this.clouds);
  }

  private createStarField(): void {
    const starCount = 500;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 200;
      positions[i3 + 1] = (Math.random() - 0.5) * 200;
      positions[i3 + 2] = (Math.random() - 0.5) * 200;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.5,
      transparent: true,
      opacity: 0.8
    });

    const stars = new THREE.Points(geometry, material);
    this.scene.add(stars);
  }

  startAnimation(): void {
    this.ngZone.runOutsideAngular(() => {
      const animate = () => {
        this.animationId = requestAnimationFrame(animate);
        
        const time = performance.now() * 0.001;

// Update particle uniforms
        if (this.particles && this.particles.material instanceof THREE.ShaderMaterial) {
          (this.particles.material.uniforms as any)['uTime'].value = time;
        }

        // Mouse following
        this.mouseX += (this.targetMouseX - this.mouseX) * 0.05;
        this.mouseY += (this.targetMouseY - this.mouseY) * 0.05;

        // Rotate particles slowly
        if (this.particles) {
          this.particles.rotation.y = time * 0.05;
          this.particles.rotation.x = Math.sin(time * 0.1) * 0.1;
        }

        // Animate globe
        if (this.globe) {
          this.globe.rotation.y = time * 0.2;
          this.globe.rotation.x = Math.sin(time * 0.1) * 0.1;
          // Subtle mouse parallax
          this.globe.position.x = -20 + this.mouseX * 0.5;
          this.globe.position.y = 5 + this.mouseY * 0.5;
        }

        // Animate clouds (slightly faster than globe)
        if (this.clouds) {
          this.clouds.rotation.y = time * 0.15;
          this.clouds.position.copy(this.globe.position);
        }

        this.renderer.render(this.scene, this.camera);
      };
      animate();
    });
  }

  onMouseMove(event: MouseEvent): void {
    this.targetMouseX = (event.clientX / this.canvasWidth) * 2 - 1;
    this.targetMouseY = -(event.clientY / this.canvasHeight) * 2 + 1;
  }

  resize(width: number, height: number): void {
    if (!this.isInitialized) return;
    
    this.canvasWidth = width;
    this.canvasHeight = height;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  ngOnDestroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    if (this.particles) {
      this.particles.geometry.dispose();
      (this.particles.material as THREE.Material).dispose();
    }
    if (this.globe) {
      this.globe.geometry.dispose();
      (this.globe.material as THREE.Material).dispose();
    }
    if (this.clouds) {
      this.clouds.geometry.dispose();
      (this.clouds.material as THREE.Material).dispose();
    }
  }
}
