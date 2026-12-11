// noImportCycles reports this file and cycle-a.ts, which import each other.
import { first } from './cycle-a';

export const second = (): number => {
  return first() + 1;
};
