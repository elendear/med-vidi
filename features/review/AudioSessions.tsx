"use client";
import {
  createContext,
  useState,
  useContext,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Review } from "../../domain/review";
export type Segment = {
  end?: number;
  time: number;
  text: string;
  original?: string;
};
export type Clip = {
  id: string;
  blob?: Blob;
  created?: number;
  language?: string;
  transcript?: Segment[];
  samples?: Float32Array;
  review?: Review;
  notes: Segment[];
  draft?: Segment;
};
export type Recordings = { working?: string; active: string; clips: Clip[] };
type Sessions = Record<string, Recordings>;
const context = createContext<
  [Sessions, Dispatch<SetStateAction<Sessions>>] | null
>(null);
export function AudioSessions({ children }: { children: ReactNode }) {
  const state = useState<Sessions>({});
  return <context.Provider value={state}>{children}</context.Provider>;
}
export function useAudioSessions() {
  return useContext(context);
}
