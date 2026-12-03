'use client';
import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('blocklib:theme', next ? 'dark' : 'light'); } catch {}
    setDark(next);
  };
  return (
    <Button variant="ghost" size="sm" onClick={toggle} className="justify-start gap-2 px-2 text-muted-foreground" aria-pressed={dark}>
      {dark ? <SunIcon /> : <MoonIcon />}{dark ? 'Light theme' : 'Dark theme'}
    </Button>
  );
}
