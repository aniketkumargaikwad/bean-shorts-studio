import {createContext, useContext} from 'react';

/** Per-language overrides for on-screen text: {"English label": "हिंदी लेबल"} from script.json "text". */
export const TextCtx = createContext<Record<string, string>>({});
export const useT = () => {
  const m = useContext(TextCtx);
  return (s: string) => (s in m ? m[s] : s);
};
