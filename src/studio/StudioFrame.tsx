'use client';

import Link from 'next/link';
import { Eye, Moon, Sun } from 'lucide-react';
import { Button } from '@ui-sdk/react/button';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { useStudioTheme } from './StudioTheme';
import './studioFrame.css';

const studios = [
  { id: 'showcase', href: '/', name: 'Showcase' },
  { id: 'models', href: '/models', name: 'Model Showcase' },
  { id: 'split', href: '/split', name: 'Split' },
  { id: 'poster', href: '/poster', name: 'Poster' },
  { id: 'ben-10', href: '/ben-10', name: 'Ben 10' },
  { id: 'pokemon', href: '/pokemon', name: 'Pokémon' },
] as const;

export interface StudioControls {
  isDark: boolean;
  isCleanMode: boolean;
  onEnterCleanMode: () => void;
  onExitCleanMode: () => void;
  showToast: (message: string) => void;
}

export function StudioFrame({ id, Studio }: { id: (typeof studios)[number]['id']; Studio: ComponentType<StudioControls> }) {
  const { isDark, toggleTheme } = useStudioTheme();
  const [isCleanMode, setIsCleanMode] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onEnterCleanMode = useCallback(() => setIsCleanMode(true), []);
  const onExitCleanMode = useCallback(() => setIsCleanMode(false), []);
  const showToast = useCallback((message: string) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (id === 'ben-10') return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key.toLowerCase() === 'h') setIsCleanMode((value) => !value);
      if (event.key === 'Escape') onExitCleanMode();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [id, onExitCleanMode]);

  return (
    <div className="studio-frame" data-studio={id}>
      {!isCleanMode && (
        <header className="studio-header">
          <a className="studio-skip" href="#studio-main">Skip to studio</a>
          <Link href="/" className="studio-brand" aria-label="Hydrilla home">
            <img className="studio-brand-mark" src="/logo/hyd01-mark.png" width={24} height={24} alt="" />
            <img className="studio-brand-word" src="/logo/hydsvgblack.svg" width={70} height={17} alt="Hydrilla" />
          </Link>
          <nav aria-label="Studio" className="studio-links">
            {studios.map(({ id: navId, href, name }) => (
              <Link key={navId} href={href} className="studio-link" aria-current={id === navId ? 'page' : undefined}>
                {name}
              </Link>
            ))}
          </nav>
          <div className="studio-header-actions">
            {id !== 'ben-10' && id !== 'models' && (
              <Button className="studio-header-action" onClick={onEnterCleanMode} aria-label="Preview only" title="Preview only">
                <Eye size={16} />
              </Button>
            )}
            {id !== 'models' && (
              <Button className="studio-header-action" onClick={toggleTheme} aria-label={isDark ? 'Light theme' : 'Dark theme'} title={isDark ? 'Light theme' : 'Dark theme'}>
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </Button>
            )}
          </div>
        </header>
      )}
      {toast && <div className="studio-toast" role="status">{toast}</div>}
      <div className="studio-body" id="studio-main" tabIndex={-1}>
        <Studio {...{ isDark, isCleanMode, onEnterCleanMode, onExitCleanMode, showToast }} />
      </div>
    </div>
  );
}
