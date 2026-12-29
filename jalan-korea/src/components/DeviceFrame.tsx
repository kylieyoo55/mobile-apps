// Responsive container (Momoring layout, Pastel Sky Blue gutters on tablet/desktop).
import React, { createContext, useContext, useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { C } from '../theme';

export type LayoutMode = {
  width: number;
  height: number;
  isTablet: boolean;
  isLandscape: boolean;
};

const LayoutCtx = createContext<LayoutMode | null>(null);
const TABLET = 600;
const MAX_PORTRAIT_W = 760;
const MAX_LANDSCAPE_W = 860;

export function useScreenSize() {
  const win = useWindowDimensions();
  const ctx = useContext(LayoutCtx);
  return ctx ? { width: ctx.width, height: ctx.height } : win;
}

export function useLayoutMode(): LayoutMode {
  const win = useWindowDimensions();
  const ctx = useContext(LayoutCtx);
  if (ctx) return ctx;
  return { width: win.width, height: win.height, isTablet: win.width >= TABLET, isLandscape: win.width > win.height };
}

export function DeviceFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TABLET;
  const isLandscape = width > height;
  const maxCol = isLandscape ? MAX_LANDSCAPE_W : MAX_PORTRAIT_W;
  const colW = isTablet ? Math.min(width, maxCol) : width;
  const hasGutters = isTablet && width > colW;
  const layout = useMemo<LayoutMode>(
    () => ({ width: colW, height, isTablet, isLandscape }),
    [colW, height, isTablet, isLandscape],
  );
  return (
    <LayoutCtx.Provider value={layout}>
      <View style={{ flex: 1, backgroundColor: hasGutters ? '#F2F7FC' : C.bg, alignItems: 'center' }}>
        <View
          style={{
            flex: 1,
            width: colW,
            backgroundColor: C.bg,
            borderLeftWidth: hasGutters ? 1 : 0,
            borderRightWidth: hasGutters ? 1 : 0,
            borderColor: '#E7F0F8',
          }}
        >
          {children}
        </View>
      </View>
    </LayoutCtx.Provider>
  );
}
