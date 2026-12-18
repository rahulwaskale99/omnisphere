import { create } from 'zustand';
import type { ChapterId } from '../features/Chapters';
export type World =
  | ChapterId
  | 'lion'
  | 'tiger'
  | 'angler'
  | 'comb'
  | 'squid'
  | 'jelly'
  | 'cells'
  | 'sequoia'
  | 'rex'
  | 'whale'
  | 'shark'
  | 'bee'
  | 'bear'
  | 'falcon';
type State = {
  active: string;
  tier: 'COSMIC' | 'BIOME' | 'SPECIMEN' | 'CELLULAR';
  peel: number;
  sense: string;
  comparison: number | null;
  environment: Record<string, number>;
  challenge: string | null;
  telemetry: unknown;
  world: World;
  hour: number;
  year: number;
  rain: boolean;
  portrait: boolean;
  director: boolean;
  change: (s: Partial<State>) => void;
};
export const useOmniStore = create<State>((set) => ({
  active: 'whale',
  tier: 'COSMIC',
  peel: 0,
  sense: 'normal',
  comparison: null,
  environment: {},
  challenge: new URLSearchParams(location.search).get('key'),
  telemetry: null,
  world: 'jelly',
  hour: 0,
  year: 2026,
  rain: false,
  portrait: false,
  director: false,
  change: set,
}));

window.addEventListener('atlas-state', (event) => {
  const update = (event as CustomEvent<Partial<State>>).detail;
  useOmniStore.setState(update);
});
