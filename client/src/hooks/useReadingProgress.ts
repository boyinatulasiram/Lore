import { useCallback, useEffect, useState } from 'react';

const READ_STORAGE_KEY = 'lore_read_articles_v1';
const RIDDLE_STORAGE_KEY = 'lore_riddle_attempts_v1';

export interface RiddleAttempt {
  selectedOptionId: string;
  isCorrect: boolean;
  attemptedAt: string;
}

function readJsonMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, T>;
  } catch {
    return {};
  }
}

export function useReadingProgress() {
  const [readSlugs, setReadSlugs] = useState<Record<string, string>>(() =>
    readJsonMap<string>(READ_STORAGE_KEY)
  );
  const [riddleAttempts, setRiddleAttempts] = useState<Record<string, RiddleAttempt>>(() =>
    readJsonMap<RiddleAttempt>(RIDDLE_STORAGE_KEY)
  );

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === READ_STORAGE_KEY) {
        setReadSlugs(readJsonMap<string>(READ_STORAGE_KEY));
      } else if (e.key === RIDDLE_STORAGE_KEY) {
        setRiddleAttempts(readJsonMap<RiddleAttempt>(RIDDLE_STORAGE_KEY));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const markAsRead = useCallback((slug: string) => {
    setReadSlugs((prev) => {
      if (prev[slug]) return prev;
      const next = { ...prev, [slug]: new Date().toISOString() };
      try {
        localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const saveRiddleAttempt = useCallback(
    (slug: string, selectedOptionId: string, isCorrect: boolean) => {
      setRiddleAttempts((prev) => {
        const next: Record<string, RiddleAttempt> = {
          ...prev,
          [slug]: {
            selectedOptionId,
            isCorrect,
            attemptedAt: new Date().toISOString(),
          },
        };
        try {
          localStorage.setItem(RIDDLE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  return {
    readSlugs,
    riddleAttempts,
    markAsRead,
    saveRiddleAttempt,
  };
}
