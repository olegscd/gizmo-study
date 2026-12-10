import { CARB_CARDS } from './carbCards';
import { LIPID_CARDS } from './lipidCards';
import { LAB_CARDS } from './labCards';
import type { Flashcard } from '../types';

export { INITIAL_FOLDERS, INITIAL_DECKS } from './decks';

export const INITIAL_CARDS: Flashcard[] = [
  ...CARB_CARDS,
  ...LIPID_CARDS,
  ...LAB_CARDS,
];
