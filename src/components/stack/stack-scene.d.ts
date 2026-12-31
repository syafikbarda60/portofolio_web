import type { Group, Scene } from 'three';
export function createStackScene(options: {
  canvas: HTMLCanvasElement;
  sections: HTMLElement[];
  projects?: { slug: string; domain?: 'web' | 'iot' | 'app' }[];
  stats?: string[];
  tools?: string[];
  jobs?: HTMLElement | null;
  jobTitles?: [string, string];
  onInside?: (inside: boolean) => void;
  onProject?: (index: number) => void;
}): { scene: Scene; node: Group; dispose(): void };
