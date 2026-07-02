import { useSettings } from '@/store/settings';
import type { Lang } from '@/utils/dates';
import { ru, Dict } from './ru';
import { en } from './en';

const dicts: Record<Lang, Dict> = { ru, en };

export function getDict(lang: Lang): Dict {
  return dicts[lang];
}

/** Reactive dictionary + current language. */
export function useT(): { t: Dict; lang: Lang } {
  const lang = useSettings((s) => s.language);
  return { t: dicts[lang], lang };
}
