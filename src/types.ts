export interface ScrollState {
  scrollY: number;
  progress: number; // 0 to 1
  scrollDirection: 'up' | 'down';
  scrollSpeed: number; // derivative of scroll progress
}

export type ActiveScene = 'pod' | 'harvest' | 'liquid' | 'finished';

export interface Point3D {
  x: number;
  y: number;
  z: number;
  u?: number;
  v?: number;
}

export interface Face3D {
  indices: number[];
  color?: string;
  centroidZ?: number;
  normal?: Point3D;
}

export interface BeanData {
  pos: Point3D;
  rot: Point3D;
  scale: Point3D;
  seed: number;
}
