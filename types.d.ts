import { Object3DNode, MaterialNode } from '@react-three/fiber';
import * as THREE from 'three';

declare module '@react-three/fiber' {
  interface ThreeElements {
    portalMaterial: MaterialNode<THREE.ShaderMaterial, typeof THREE.ShaderMaterial> & {
      u_time?: number;
      u_scroll?: number;
      u_videoTexture?: THREE.VideoTexture | THREE.Texture;
    };
  }
}
