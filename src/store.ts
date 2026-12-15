import { useEffect, useState } from "react";

export interface PipState {
  visible: boolean;
  url: string;
  size: number; // fraction of screen width
  position: "bottom-right" | "top-right" | "bottom-left" | "top-left";
  title: string;
  audioOnly: boolean;
  paused: boolean;
  floating: boolean;
  customX: number | null; // fraction of screen width
  customY: number | null;
  signin: boolean;
  item: any;
  queue: any[];
  progressBase: { t: number; at: number };
}

let state: PipState = {
  visible: false,
  url: "",
  size: 0.38,
  position: "bottom-right",
  title: "",
  audioOnly: false,
  paused: false,
  floating: true,
  customX: null,
  customY: null,
  signin: false,
  item: null,
  queue: [],
  progressBase: { t: 0, at: 0 },
};

const listeners = new Set<(s: PipState) => void>();

export const pipStore = {
  get: () => state,
  set(patch: Partial<PipState>) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
  },
  subscribe(fn: (s: PipState) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

export function usePipState(): PipState {
  const [s, setS] = useState(pipStore.get());
  useEffect(() => pipStore.subscribe(setS), []);
  return s;
}
