declare module 'three' {
  // Scene and Rendering
  export class Scene {
    fog?: FogExp2;
    background: Color | null;
    add(...objects: any[]): void;
    remove(...objects: any[]): void;
  }
  
  export class PerspectiveCamera {
    position: Vector3;
    aspect: number;
    constructor(fov: number, aspect: number, near: number, far: number);
    lookAt(x: number, y: number, z: number): void;
    updateProjectionMatrix(): void;
  }
  
  export class WebGLRenderer {
    domElement: HTMLCanvasElement;
    outputColorSpace: string;
    toneMapping: number;
    toneMappingExposure: number;
    constructor(options?: any);
    setSize(width: number, height: number): void;
    setClearColor(color: number, alpha: number): void;
    render(scene: Scene, camera: PerspectiveCamera): void;
    dispose(): void;
    setPixelRatio(ratio: number): void;
    getPixelRatio(): number;
  }
  
  // Base class for all objects
  export class Object3D {
    position: Vector3;
    rotation: Euler;
    scale: Vector3;
    children: Object3D[];
    userData: any;
    visible: boolean;
    add(...objects: any[]): void;
    remove(...objects: any[]): void;
  }
  
  // Objects and Groups
  export class Group extends Object3D {
    add(...objects: any[]): void;
    remove(...objects: any[]): void;
    rotation: Euler;
  }
  
  export class Mesh extends Object3D {
    position: Vector3;
    rotation: Euler;
    scale: Vector3;
    material: Material;
    geometry: Geometry;
    userData: any;
    visible: boolean;
    add(...objects: any[]): void;
    remove(...objects: any[]): void;
    constructor(geometry?: Geometry, material?: Material);
  }
  
  export class Points extends Object3D {
    position: Vector3;
    material: Material;
    geometry: Geometry;
    rotation: Euler;
    userData: any;
    constructor(geometry?: Geometry, material?: Material);
  }
  
  // Geometries
  export class BufferGeometry {
    attributes: any;
    setAttribute(name: string, attribute: BufferAttribute): void;
    dispose(): void;
  }
  
  export class SphereGeometry extends BufferGeometry {
    constructor(radius: number, widthSegments: number, heightSegments: number);
  }
  
  export class CylinderGeometry extends BufferGeometry {
    constructor(radiusTop: number, radiusBottom: number, height: number, radialSegments: number);
  }
  
  export class ConeGeometry extends BufferGeometry {
    constructor(radius: number, height: number, radialSegments: number);
  }
  
  export class OctahedronGeometry extends BufferGeometry {
    constructor(radius: number);
  }
  
  export class TorusGeometry extends BufferGeometry {
    constructor(radius: number, tubeRadius: number, radialSegments: number, tubularSegments: number);
  }
  
  export class IcosahedronGeometry extends BufferGeometry {
    constructor(radius: number, detail: number);
  }
  
  export class Shape {
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    splineThru(pts: Vector2[]): void;
  }
  
  export class ExtrudeGeometry extends BufferGeometry {
    constructor(shape: Shape, options: any);
  }
  
  export type Geometry = BufferGeometry | SphereGeometry | CylinderGeometry | ConeGeometry | OctahedronGeometry | TorusGeometry | IcosahedronGeometry | ExtrudeGeometry;
  
  // Materials
  export class Material {
    dispose(): void;
    opacity?: number;
    transparent?: boolean;
    emissiveIntensity?: number;
  }
  
  export class MeshPhongMaterial extends Material {
    opacity?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    constructor(options?: any);
  }
  
  export class MeshBasicMaterial extends Material {
    constructor(options?: any);
  }
  
  export class ShaderMaterial extends Material {
    uniforms?: any;
    vertexShader?: string;
    fragmentShader?: string;
    constructor(options?: any);
  }
  
  export class PointsMaterial extends Material {
    size: number;
    constructor(options?: any);
  }
  
  // Lights
  export class Light extends Object3D {
    position: Vector3;
  }
  
  export class AmbientLight extends Light {
    constructor(color: number, intensity: number);
  }
  
  export class DirectionalLight extends Light {
    constructor(color: number, intensity: number);
  }
  
  export class PointLight extends Light {
    constructor(color: number, intensity: number);
  }
  
  // Attributes
  export class BufferAttribute {
    constructor(array: ArrayLike<number>, itemSize: number);
  }
  
  // Math
  export class Vector2 {
    constructor(x?: number, y?: number);
  }
  
  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    normalize(): Vector3;
    set(x: number, y: number, z: number): Vector3;
    copy(v: Vector3): Vector3;
  }
  
  export class Euler {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number, order?: string);
  }
  
  export class Color {
    r: number;
    g: number;
    b: number;
    constructor(hex?: number | string);
  }
  
  // Fog
  export class FogExp2 {
    constructor(color: number, density: number);
  }
  
  // Constants
  export const AdditiveBlending: number;
  export const BackSide: number;
  export const DoubleSide: number;
  export const SRGBColorSpace: string;
  export const ACESFilmicToneMapping: number;
  
  // Tone Mapping
  export const LinearToneMapping: number;
  export const ReinhardToneMapping: number;
  
  // Color Space
  export const LinearSRGBColorSpace: string;
}
