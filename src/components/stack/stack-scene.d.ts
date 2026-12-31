import type { Group, Scene } from 'three';
export function createStackScene(options: {
  canvas: HTMLCanvasElement;
  sections: HTMLElement[];
  projects?: { slug: string; domain?: 'web' | 'iot' | 'app'; title?: string; dark?: boolean }[];
  stats?: string[];
  tools?: string[];
  jobs?: HTMLElement | null;
  jobTitles?: [string, string];
  crew?: HTMLElement | null;
  crewOptions?: { newUnit?: string[]; years?: [string, string, string] };
  inset?: number;
  name?: string | null;
  route?: boolean;
  routeOptions?: { words?: string[]; endpoint?: string };
  finale?: boolean;
  onTurn?: (value: number) => void;
  onInside?: (inside: boolean) => void;
  onProject?: (index: number) => void;
}): { scene: Scene; node: Group; setVisitor(name: string): void; send(name: string): void; dispose(): void };
/** 44 bar widths (1 to 4), always the same for the same name. Even indexes are black. */
export function barcode(name: string): number[];
