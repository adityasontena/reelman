'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS } from '@/templates/split/settings';

function useSplitProject() {
  const [imageUrl, setImageUrl] = useState('/demo/sample-image.jpg');
  const [imageFileName, setImageFileName] = useState('sample-image.jpg');
  const [modelUrl, setModelUrl] = useState('/demo/sample-model.glb');
  const [modelFileName, setModelFileName] = useState('sample-model.glb');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const prevUrlsRef = useRef<string[]>([]);

  useEffect(() => () => {
    prevUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  return { imageUrl, setImageUrl, imageFileName, setImageFileName, modelUrl, setModelUrl, modelFileName, setModelFileName, settings, setSettings, prevUrlsRef };
}

const StudioContext = createContext<{
  isDark: boolean;
  toggleTheme: () => void;
  split: ReturnType<typeof useSplitProject>;
} | null>(null);

export function StudioTheme({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const split = useSplitProject();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  return (
    <StudioContext.Provider value={{ isDark, toggleTheme: () => setIsDark((value) => !value), split }}>
      {children}
    </StudioContext.Provider>
  );
}

export function useStudioTheme() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error('StudioTheme is missing');
  return studio;
}
