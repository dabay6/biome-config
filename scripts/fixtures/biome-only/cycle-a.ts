// noImportCycles reports this file and cycle-b.ts, which import each other.
import { second } from './cycle-b';

export const first = (): number => {
  return second() + 1;
};
