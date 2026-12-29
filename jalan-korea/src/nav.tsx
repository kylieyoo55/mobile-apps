import { createContext, useContext } from 'react';
import type { PaywallReason } from './lib/accessControl';
import type { Track } from './types';

export type Tab = 'learn' | 'review' | 'kdrama' | 'tryout' | 'profile';

export type Route =
  | { name: 'native' }
  | { name: 'track' }
  | { name: 'level' }
  | { name: 'levelTest' }
  | { name: 'tabs'; tab?: Tab }
  | { name: 'hangul' }
  | { name: 'lesson'; track: Track; chapter: number; step: number; session?: number }
  | { name: 'checkpoint'; checkpointId: string }
  | { name: 'reviewQuiz' }
  | { name: 'mock'; exam: 'TOPIK I' | 'TOPIK II' | 'EPS-TOPIK'; setNum: number }
  | {
      name: 'complete';
      xp: number;
      acc: number;
      passed: boolean;
      title: string;
      subtitle: string;
      certTrack?: Track;
      durationSec?: number;
      maxCombo?: number;
      sessionInfo?: { current: number; total: number };
      nextAction?: { label: string; route: Route };
    }
  | { name: 'kdramaGroup'; group: number }
  | { name: 'kdramaScene'; id: string }
  | { name: 'pricing'; reason?: PaywallReason; recommended?: 'pro' | 'plus' }
  | { name: 'parentReport' }
  | { name: 'certificates' };

export type Nav = {
  route: Route;
  push: (r: Route) => void;
  back: () => void;
  reset: (r: Route) => void;
};

export const NavCtx = createContext<Nav>(null as unknown as Nav);
export const useNav = () => useContext(NavCtx);
