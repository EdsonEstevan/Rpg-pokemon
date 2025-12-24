export type TextSpeed = 'slow' | 'mid' | 'fast';

export interface OptionsState {
  textSpeed: TextSpeed;
  autoSave: boolean;
  confirmActions: boolean;
}

const KEY = 'firered_text_options_v1';

const defaultOptions: OptionsState = {
  textSpeed: 'mid',
  autoSave: false,
  confirmActions: true,
};

export function loadOptions(): OptionsState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...defaultOptions };
  }

  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...defaultOptions };
    const parsed = JSON.parse(raw) as Partial<OptionsState>;
    return {
      ...defaultOptions,
      ...parsed,
    };
  } catch (err) {
    console.error('Failed to load options', err);
    return { ...defaultOptions };
  }
}

export function saveOptions(opts: OptionsState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(KEY, JSON.stringify(opts));
  } catch (err) {
    console.error('Failed to save options', err);
  }
}
