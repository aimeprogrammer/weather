import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, AfterViewInit, NgZone } from '@angular/core';
import * as THREE from 'three';

export type WeatherIconType = 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' | 'partly-cloudy' | 'cyber-climate' | 'digital-weather';

@Component({
  selector: 'app-weather-icon-3d',
  template: `
    <div class="weather-icon-container">
      <canvas #canvas class="weather-canvas"></canvas>
      <div class="hud-overlay" *ngIf="showHUD">
        <div class="hud-corner top-left">
          <span class="hud-label">TEMP</span>
          <span class="hud-value">{{temperature}}°C</span>
        </div>
        <div class="hud-corner top-right">
          <span class="hud-label">HUMID</span>
          <span class="hud-value">{{humidity}}%</span>
        </div>
        <div class="hud-corner bottom-left">
          <span class="hud-label">CO2</span>
          <span class="hud-value">{{co2}}ppm</span>
        </div>
        <div class="hud-corner bottom-right">
          <span class="hud-label">AQI</span>
          <span class="hud-value">{{aqi}}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .weather-icon-container {
      width: 100%;
      height: 100%;
      position: relative;
      overflow: hidden;
      background: radial-gradient(ellipse at center, rgba(0, 243, 255, 0.1), transparent);
    }
    .weather-canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .hud-overlay {
      position: absolute;
      width: 100%;
      height: 100%;
      pointer-events: none;
      font-family: 'Courier New', monospace;
      font-weight: bold;
    }
    .hud-corner {
      position: absolute;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-size: 10px;
    }
    .top-left {
      top: 8px;
      left: 8px;
      border: 2px solid #00f3ff;
      padding: 6px 10px;
    }
    .top-right {
      top: 8px;
      right: 8px;
      border: 2px solid #ff00ff;
      padding: 6px 10px;
    }
    .bottom-left {
      bottom: 8px;
      left: 8px;
      border: 2px solid #39ff14;
      padding: 6px 10px;
    }
    .bottom-right {
      bottom: 8px;
      right: 8px;
      border: 2px solid #ffaa00;
      padding: 6px 10px;
    }
    .hud-label {
      color: #00f3ff;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .hud-value {
      color: #39ff14;
      font-size: 11px;
      text-shadow: 0 0 10px #39ff14;
    }
  `]
})
export class WeatherIcon3DComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @Input() type: WeatherIconType = 'cyber-climate';
  @Input() size: number = 100;
  @Input() interactive: boolean = true;
  @Input() showHUD: boolean = true;
  @Input() temperature: number = 24;
  @Input() humidity: number = 65;
  @Input() co2: number = 412;
  @Input() aqi: number = 45;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private iconGroup!: THREE.Group;
  private particleSystem!: THREE.Points;
  private dataRings: THREE.Mesh[] = [];
  private glitchElements: THREE.Mesh[] = [];
  private animationId!: number;
  private mouseX: number = 0;
  private mouseY: number = 0;
  private targetRotationX: number = 0;
  private targetRotationY: number = 0;
  private glitchTime: number = 0;
  private scanlineIntensity: number = 0;

  constructor(private ngZone: NgZone) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initThreeJS();
  }

  private initThreeJS(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = this.size;
    const height = this.size;

    // Scene with cyberpunk fog
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0a1f, 0.03);
    this.scene.background = new THREE.Color(0x0a0a1f);

    // Camera
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    this.camera.position.z = 35;

    // Renderer with advanced settings
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    // Create icon based on type
    this.iconGroup = new THREE.Group();
    this.createWeatherIcon();
    this.scene.add(this.iconGroup);

    // Add cyberpunk particle system background
    this.createParticleSystem();
    this.scene.add(this.particleSystem);

    // Add data visualization rings
    this.createDataRings();

    // Advanced lighting for cyberpunk effect
    const ambientLight = new THREE.AmbientLight(0x00f3ff, 0.3);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xff00ff, 0.8);
    directionalLight.position.set(15, 15, 15);
    this.scene.add(directionalLight);

    const pointLight1 = new THREE.PointLight(0x00f3ff, 1);
    pointLight1.position.set(-15, 0, 15);
    this.scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 0.8);
    pointLight2.position.set(15, 0, 15);
    this.scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(0x39ff14, 0.6);
    pointLight3.position.set(0, 15, 0);
    this.scene.add(pointLight3);

    // Add mouse interaction if enabled
    if (this.interactive) {
      canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
      canvas.addEventListener('mouseleave', this.onMouseLeave.bind(this));
    }

    this.startAnimation();
  }

  private createParticleSystem(): void {
    const particleCount = 2000;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const cyberpunkColors = [
      new THREE.Color(0x00f3ff), // Cyan
      new THREE.Color(0xff00ff), // Magenta
      new THREE.Color(0x39ff14), // Green
      new THREE.Color(0xffaa00), // Orange
      new THREE.Color(0x00cec9), // Teal
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;

      const color = cyberpunkColors[Math.floor(Math.random() * cyberpunkColors.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.3,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true
    });

    this.particleSystem = new THREE.Points(geometry, material);
  }

  private createDataRings(): void {
    const ringRadii = [8, 12, 16];
    const ringColors = [0x00f3ff, 0xff00ff, 0x39ff14];

    ringRadii.forEach((radius, index) => {
      const geometry = new THREE.TorusGeometry(radius, 0.3, 32, 100);
      const material = new THREE.MeshPhongMaterial({
        color: ringColors[index],
        emissive: ringColors[index],
        emissiveIntensity: 0.5,
        shininess: 100,
        wireframe: false
      });
      const ring = new THREE.Mesh(geometry, material);
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      (ring as any).userData.rotationSpeed = 0.001 * (index + 1);
      this.dataRings.push(ring);
      this.iconGroup.add(ring);
    });
  }

  private createWeatherIcon(): void {
    switch (this.type) {
      case 'sun':
        this.createCyberpunkSun();
        break;
      case 'cloud':
        this.createCyberpunkCloud();
        break;
      case 'rain':
        this.createCyberpunkRain();
        break;
      case 'snow':
        this.createCyberpunkSnow();
        break;
      case 'storm':
        this.createCyberpunkStorm();
        break;
      case 'partly-cloudy':
        this.createCyberpunkPartlyCloud();
        break;
      case 'cyber-climate':
        this.createClimateMonitor();
        break;
      case 'digital-weather':
        this.createDigitalWeatherSphere();
        break;
    }
  }

  private createCyberpunkSun(): void {
    // Central holographic sun sphere
    const sunGeometry = new THREE.SphereGeometry(6, 64, 64);
    const sunMaterial = new THREE.MeshPhongMaterial({
      color: 0xffaa00,
      emissive: 0xff6600,
      emissiveIntensity: 0.8,
      shininess: 100,
      wireframe: false
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    (sun as any).userData.originalScale = 6;
    this.iconGroup.add(sun);

    // Animated energy rays (cyberpunk style)
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2;
      const rayGeometry = new THREE.ConeGeometry(0.4, 8, 6);
      const rayMaterial = new THREE.MeshPhongMaterial({
        color: 0xffdd00,
        emissive: 0xff8800,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.8
      });
      const ray = new THREE.Mesh(rayGeometry, rayMaterial);
      ray.position.x = Math.cos(angle) * 12;
      ray.position.y = Math.sin(angle) * 12;
      ray.rotation.z = angle + Math.PI / 2;
      (ray as any).userData.angle = angle;
      (ray as any).userData.distance = 12;
      this.glitchElements.push(ray);
      this.iconGroup.add(ray);
    }

    // Outer glow field
    const glowGeometry = new THREE.SphereGeometry(8.5, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    this.iconGroup.add(glow);
  }

  private createCyberpunkCloud(): void {
    // Cloud particles with neon edges
    const cloudParts = [
      { radius: 5, x: 0, y: 0, z: 0 },
      { radius: 3.5, x: -5, y: -0.5, z: 0 },
      { radius: 3.5, x: 5, y: -0.5, z: 0 },
      { radius: 2.5, x: -2.5, y: 2, z: 0 },
      { radius: 2.5, x: 2.5, y: 2, z: 0 },
      { radius: 2, x: -7, y: 0, z: 0 },
      { radius: 2, x: 7, y: 0, z: 0 },
    ];

    cloudParts.forEach((part, idx) => {
      const geometry = new THREE.SphereGeometry(part.radius, 32, 32);
      const material = new THREE.MeshPhongMaterial({
        color: 0x00f3ff,
        emissive: 0x0088ff,
        emissiveIntensity: 0.4,
        shininess: 60,
        wireframe: false
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(part.x, part.y, part.z);
      
      // Add wireframe overlay for cyberpunk look
      const wireGeometry = new THREE.SphereGeometry(part.radius, 16, 16);
      const wireMaterial = new THREE.MeshBasicMaterial({
        wireframe: true,
        color: 0x39ff14,
        transparent: true,
        opacity: 0.3
      });
      const wireframeMesh = new THREE.Mesh(wireGeometry, wireMaterial);
      wireframeMesh.position.copy(mesh.position);
      
      this.iconGroup.add(mesh);
      this.iconGroup.add(wireframeMesh);
      this.glitchElements.push(mesh);
    });
  }

  private createCyberpunkRain(): void {
    // Neon rain cloud
    this.createCyberpunkCloud();

    // Cyberpunk rain drops with energy trails
    const rainMaterial = new THREE.MeshPhongMaterial({
      color: 0x00aaff,
      emissive: 0x0055ff,
      emissiveIntensity: 0.6,
      shininess: 80
    });

    for (let i = 0; i < 12; i++) {
      const dropGeometry = new THREE.ConeGeometry(0.4, 3, 8);
      const drop = new THREE.Mesh(dropGeometry, rainMaterial);
      drop.position.x = (Math.random() - 0.5) * 14;
      drop.position.y = -7 - Math.random() * 4;
      drop.position.z = (Math.random() - 0.5) * 4;
      drop.rotation.x = Math.PI;
      (drop as any).userData.originalY = drop.position.y;
      (drop as any).userData.speed = 0.4 + Math.random() * 0.3;
      (drop as any).userData.glowIntensity = 0.3 + Math.random() * 0.3;
      
      this.glitchElements.push(drop);
      this.iconGroup.add(drop);
    }
  }

  private createCyberpunkSnow(): void {
    // Neon cloud
    this.createCyberpunkCloud();

    // Crystalline snowflakes with digital glow
    for (let i = 0; i < 14; i++) {
      const snowGeometry = new THREE.OctahedronGeometry(0.6);
      const snowMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        emissive: 0x00f3ff,
        emissiveIntensity: 0.5,
        shininess: 120
      });
      const snow = new THREE.Mesh(snowGeometry, snowMaterial);
      snow.position.x = (Math.random() - 0.5) * 16;
      snow.position.y = -7 - Math.random() * 4;
      snow.position.z = (Math.random() - 0.5) * 4;
      (snow as any).userData.originalY = snow.position.y;
      (snow as any).userData.speed = 0.2 + Math.random() * 0.2;
      (snow as any).userData.rotationSpeed = 0.05 + Math.random() * 0.05;
      (snow as any).userData.spinAxis = new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize();
      
      this.glitchElements.push(snow);
      this.iconGroup.add(snow);
    }
  }

  private createCyberpunkStorm(): void {
    // Dark storm cloud base
    const cloudParts = [
      { radius: 5, x: 0, y: 0, z: 0 },
      { radius: 3.5, x: -5, y: -1, z: 0 },
      { radius: 3.5, x: 5, y: -1, z: 0 },
      { radius: 2.5, x: -2.5, y: 2, z: 0 },
      { radius: 2.5, x: 2.5, y: 2, z: 0 },
    ];

    cloudParts.forEach(part => {
      const geometry = new THREE.SphereGeometry(part.radius, 32, 32);
      const material = new THREE.MeshPhongMaterial({
        color: 0x1a1a2e,
        emissive: 0x0a0a1f,
        emissiveIntensity: 0.3,
        shininess: 20
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(part.x, part.y, part.z);
      this.iconGroup.add(mesh);
    });

    // Multiple lightning bolts with digital effect
    const lightningBolts = 3;
    for (let bolt = 0; bolt < lightningBolts; bolt++) {
      const xOffset = (bolt - 1) * 5;
      const lightningGeometry = new THREE.CylinderGeometry(0.3, 0.2, 12, 4);
      const lightningMaterial = new THREE.MeshPhongMaterial({
        color: 0xffff00,
        emissive: 0xffff00,
        emissiveIntensity: 0.9,
        wireframe: false
      });
      const lightning = new THREE.Mesh(lightningGeometry, lightningMaterial);
      lightning.position.set(xOffset, -4, 0);
      lightning.rotation.z = Math.PI / 6;
      (lightning as any).userData.isLightning = true;
      (lightning as any).userData.boltIndex = bolt;
      this.glitchElements.push(lightning);
      this.iconGroup.add(lightning);
    }
  }

  private createCyberpunkPartlyCloud(): void {
    // Cyberpunk sun (half visible)
    const sunGeometry = new THREE.SphereGeometry(4, 32, 32);
    const sunMaterial = new THREE.MeshPhongMaterial({
      color: 0xffaa00,
      emissive: 0xff6600,
      emissiveIntensity: 0.6
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(-4, 1, 0);
    this.iconGroup.add(sun);

    // Cyberpunk cloud covering
    const cloudParts = [
      { radius: 4, x: 2, y: -1, z: 0 },
      { radius: 3.5, x: -1, y: 0, z: 0 },
      { radius: 3, x: 5, y: 0, z: 0 },
      { radius: 2.5, x: 0, y: 2, z: 0 },
    ];

    cloudParts.forEach(part => {
      const geometry = new THREE.SphereGeometry(part.radius, 32, 32);
      const material = new THREE.MeshPhongMaterial({
        color: 0x00f3ff,
        emissive: 0x0088ff,
        emissiveIntensity: 0.4,
        shininess: 50
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(part.x, part.y, part.z);
      this.glitchElements.push(mesh);
      this.iconGroup.add(mesh);
    });
  }

  private createClimateMonitor(): void {
    // Central climate sphere (holographic)
    const climateGeometry = new THREE.IcosahedronGeometry(6, 4);
    const climateMaterial = new THREE.MeshPhongMaterial({
      color: 0x39ff14,
      emissive: 0x00ff00,
      emissiveIntensity: 0.4,
      wireframe: false,
      shininess: 100
    });
    const climateSphere = new THREE.Mesh(climateGeometry, climateMaterial);
    (climateSphere as any).userData.isClimateSphere = true;
    this.iconGroup.add(climateSphere);

    // Wireframe overlay
    const wireGeometry = new THREE.IcosahedronGeometry(6.2, 3);
    const wireMaterial = new THREE.MeshBasicMaterial({
      wireframe: true,
      color: 0xff00ff,
      transparent: true,
      opacity: 0.5
    });
    const wireframe = new THREE.Mesh(wireGeometry, wireMaterial);
    (wireframe as any).userData.wireframeOverlay = true;
    this.iconGroup.add(wireframe);
  }

  private createDigitalWeatherSphere(): void {
    // Multi-layered digital weather sphere
    const layers = [
      { radius: 4, color: 0x00f3ff, opacity: 0.6 },
      { radius: 5.5, color: 0xff00ff, opacity: 0.4 },
      { radius: 7, color: 0x39ff14, opacity: 0.3 }
    ];

    layers.forEach((layer, idx) => {
      const geometry = new THREE.SphereGeometry(layer.radius, 64, 64);
      const material = new THREE.MeshPhongMaterial({
        color: layer.color,
        emissive: layer.color,
        emissiveIntensity: 0.3 + idx * 0.2,
        transparent: true,
        opacity: layer.opacity,
        side: THREE.DoubleSide
      });
      const sphere = new THREE.Mesh(geometry, material);
      (sphere as any).userData.layerIndex = idx;
      (sphere as any).userData.rotationAxis = new THREE.Vector3(
        Math.random(),
        Math.random(),
        Math.random()
      ).normalize();
      this.glitchElements.push(sphere);
      this.iconGroup.add(sphere);
    });
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    this.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.targetRotationX = this.mouseY * 0.5;
    this.targetRotationY = this.mouseX * 0.5;
  }

  private onMouseLeave(): void {
    this.targetRotationX = 0;
    this.targetRotationY = 0;
  }

  private startAnimation(): void {
    this.ngZone.runOutsideAngular(() => {
      const animate = () => {
        this.animationId = requestAnimationFrame(animate);

        const time = performance.now() * 0.001;
        this.glitchTime = time;

        // Rotate icon based on mouse interaction
        this.iconGroup.rotation.x += (this.targetRotationX - this.iconGroup.rotation.x) * 0.08;
        this.iconGroup.rotation.y += (this.targetRotationY - this.iconGroup.rotation.y) * 0.08;

        // Animate data rings
        this.dataRings.forEach((ring, idx) => {
          ring.rotation.x += ring.userData.rotationSpeed;
          ring.rotation.y += ring.userData.rotationSpeed * 0.7;
          ring.rotation.z += ring.userData.rotationSpeed * 0.5;
          
          // Pulsing effect
          const pulse = Math.sin(time * 2 + idx) * 0.3 + 0.7;
          (ring.material as THREE.Material).opacity = pulse * 0.7;
        });

        // Animate particle system
        if (this.particleSystem) {
          this.particleSystem.rotation.x = time * 0.02;
          this.particleSystem.rotation.y = time * 0.03;
          
          const positions = this.particleSystem.geometry.attributes.position.array as Float32Array;
          for (let i = 0; i < positions.length; i += 3) {
            positions[i + 1] -= 0.05;
            if (positions[i + 1] < -40) {
              positions[i + 1] = 40;
            }
          }
          this.particleSystem.geometry.attributes.position.needsUpdate = true;
        }

        // Apply glitch effects to elements
        this.glitchElements.forEach((element, idx) => {
          if (Math.random() > 0.98) {
            const glitchAmount = (Math.random() - 0.5) * 0.5;
            element.position.x += glitchAmount;
            element.position.y += glitchAmount * 0.5;
          }
        });

        // Weather-specific animations
        switch (this.type) {
          case 'sun':
            this.iconGroup.rotation.z = time * 0.3;
            this.animateCyberpunkSun(time);
            break;
          case 'rain':
            this.animateCyberpunkRain(time);
            break;
          case 'snow':
            this.animateCyberpunkSnow(time);
            break;
          case 'storm':
            this.animateCyberpunkStorm(time);
            break;
          case 'cyber-climate':
            this.animateClimateMonitor(time);
            break;
          case 'digital-weather':
            this.animateDigitalWeatherSphere(time);
            break;
        }

        // Apply cyberpunk scanline effect
        this.scanlineIntensity = Math.sin(time * 3) * 0.2 + 0.3;

        this.renderer.render(this.scene, this.camera);
      };
      animate();
    });
  }

  private animateCyberpunkSun(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.angle !== undefined) {
        const baseDistance = element.userData.distance;
        const pulse = Math.sin(time * 2 + element.userData.angle) * 1.5 + 1;
        element.position.x = Math.cos(element.userData.angle) * baseDistance * pulse;
        element.position.y = Math.sin(element.userData.angle) * baseDistance * pulse;
        element.position.z = Math.sin(time * 3 + element.userData.angle) * 2;
        element.rotation.z = element.userData.angle + time * 2;
      }
    });
  }

  private animateCyberpunkRain(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.originalY !== undefined) {
        element.position.y -= element.userData.speed;
        element.position.z = Math.sin(time * 5 + element.userData.speed) * 2;
        element.rotation.z = time * 2;
        
        // Add glow intensity pulsing
        if (element.material instanceof THREE.MeshPhongMaterial) {
          const glow = Math.sin(time * 4) * 0.2 + 0.4;
          element.material.emissiveIntensity = glow;
        }
        
        if (element.position.y < -20) {
          element.position.y = element.userData.originalY;
        }
      }
    });
  }

  private animateCyberpunkSnow(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.originalY !== undefined) {
        element.position.y -= element.userData.speed;
        element.position.x += Math.sin(time * 1.5 + element.userData.speed) * 0.1;
        element.position.z += Math.cos(time * 1.5 + element.userData.speed) * 0.1;
        
        // 3D rotation with spin axis
        if (element.userData.spinAxis) {
          const rotationSpeed = element.userData.rotationSpeed;
          element.rotation.x += rotationSpeed * element.userData.spinAxis.x;
          element.rotation.y += rotationSpeed * element.userData.spinAxis.y;
          element.rotation.z += rotationSpeed * element.userData.spinAxis.z;
        }
        
        if (element.position.y < -20) {
          element.position.y = element.userData.originalY;
        }
      }
    });
  }

  private animateCyberpunkStorm(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.isLightning) {
        // Lightning flicker with intensity
        const flicker = Math.random();
        if (flicker > 0.7) {
          element.visible = true;
          if (element.material instanceof THREE.MeshPhongMaterial) {
            element.material.emissiveIntensity = 0.6 + Math.random() * 0.4;
          }
          element.position.z = (Math.random() - 0.5) * 0.5;
        } else {
          element.visible = false;
        }
      }
    });
  }

  private animateClimateMonitor(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.isClimateSphere) {
        element.rotation.x += 0.003;
        element.rotation.y += 0.005;
        element.rotation.z += 0.002;
        
        // Pulsing glow based on temp/humidity
        const tempPulse = Math.sin(time * 2) * 0.2;
        if (element.material instanceof THREE.MeshPhongMaterial) {
          element.material.emissiveIntensity = 0.4 + tempPulse;
        }
      } else if (element.userData.wireframeOverlay) {
        element.rotation.x -= 0.004;
        element.rotation.y -= 0.006;
        element.rotation.z -= 0.003;
      }
    });
  }

  private animateDigitalWeatherSphere(time: number): void {
    this.glitchElements.forEach((element) => {
      if (element.userData.layerIndex !== undefined) {
        const axis = element.userData.rotationAxis;
        const speed = 0.001 * (element.userData.layerIndex + 1);
        element.rotation.x += speed * axis.x;
        element.rotation.y += speed * axis.y;
        element.rotation.z += speed * axis.z;
        
        // Fluctuating opacity for digital effect
        const opacity = Math.sin(time * 2.5 + element.userData.layerIndex) * 0.15 + 0.35;
        if (element.material instanceof THREE.MeshPhongMaterial) {
          element.material.opacity = opacity;
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
