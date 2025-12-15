import { VocabularyItem } from '../types';

const KEYS = {
  VOCAB: 'lingoread_vocab',
  BOOKS: 'lingoread_books_progress',
  SILICONFLOW_KEY: 'lingoread_sf_key',
  TRANS_MODEL: 'lingoread_sf_trans_model',
  QUIZ_MODEL: 'lingoread_sf_quiz_model',
};

// Default Models
// Optimization: Switch to 7B model for translation by default for "Fast Network Translation" experience
export const DEFAULT_TRANS_MODEL = 'Qwen/Qwen2.5-7B-Instruct'; 
export const DEFAULT_QUIZ_MODEL = 'deepseek-ai/DeepSeek-V3';

// --- API Key & Model Management ---

export const getApiKey = (): string => {
  return localStorage.getItem(KEYS.SILICONFLOW_KEY) || '';
};

export const setApiKey = (key: string) => {
  localStorage.setItem(KEYS.SILICONFLOW_KEY, key);
};

export const getTranslationModel = (): string => {
  return localStorage.getItem(KEYS.TRANS_MODEL) || DEFAULT_TRANS_MODEL;
};

export const setTranslationModel = (model: string) => {
  localStorage.setItem(KEYS.TRANS_MODEL, model);
};

export const getQuizModel = (): string => {
  return localStorage.getItem(KEYS.QUIZ_MODEL) || DEFAULT_QUIZ_MODEL;
};

export const setQuizModel = (model: string) => {
  localStorage.setItem(KEYS.QUIZ_MODEL, model);
};

// --- Vocabulary & Ebbinghaus ---
const REVIEW_INTERVALS = [1, 2, 4, 7, 15];

export const getVocabulary = (): VocabularyItem[] => {
  const stored = localStorage.getItem(KEYS.VOCAB);
  return stored ? JSON.parse(stored) : [];
};

export const findCachedVocabulary = (text: string): VocabularyItem | undefined => {
  const list = getVocabulary();
  return list.find(item => item.word.toLowerCase() === text.toLowerCase());
};

export const addOrUpdateVocabulary = (
  text: string, 
  data: { definition: string, phonetic?: string, example?: string, isSentence: boolean, translation?: string }
) => {
  const list = getVocabulary();
  const existingIndex = list.findIndex(item => item.word.toLowerCase() === text.toLowerCase());
  const now = Date.now();

  if (existingIndex > -1) {
    const item = list[existingIndex];
    item.lookupCount += 1;
    item.lastReviewDate = now;
    
    // Calculate next review date based on lookup count
    const intervalIndex = Math.min(item.lookupCount - 1, REVIEW_INTERVALS.length - 1);
    const daysToAdd = REVIEW_INTERVALS[intervalIndex];
    item.nextReviewDate = now + (daysToAdd * 24 * 60 * 60 * 1000);
    
    list[existingIndex] = item;
  } else {
    // New Item
    const newItem: VocabularyItem = {
      word: text,
      definition: data.definition,
      phonetic: data.phonetic,
      example: data.example,
      translation: data.translation,
      isSentence: data.isSentence,
      lookupCount: 1,
      lastReviewDate: now,
      nextReviewDate: now + (1 * 24 * 60 * 60 * 1000) // 1 day later
    };
    list.push(newItem);
  }
  
  localStorage.setItem(KEYS.VOCAB, JSON.stringify(list));
  return list;
};

export const removeVocabulary = (word: string) => {
  const list = getVocabulary().filter(item => item.word !== word);
  localStorage.setItem(KEYS.VOCAB, JSON.stringify(list));
  return list;
};

// --- Book Progress & Bookmarks ---

interface BookProgress {
  lastPage: number;
  bookmarks: number[];
  lastReadTime: number;
  lastQuizPage?: number; // Tracks the end page of the last generated quiz
}

// Helper to generate a unique key for a file (Name + Size is usually unique enough for local use)
export const getFileId = (file: File) => `${file.name}_${file.size}`;

export const getBookProgress = (fileId: string): BookProgress | null => {
  const allBooks = JSON.parse(localStorage.getItem(KEYS.BOOKS) || '{}');
  return allBooks[fileId] || null;
};

export const saveBookProgress = (fileId: string, page: number, bookmarks: number[], lastQuizPage?: number) => {
  const allBooks = JSON.parse(localStorage.getItem(KEYS.BOOKS) || '{}');
  const existing = allBooks[fileId] || {};
  
  allBooks[fileId] = {
    ...existing,
    lastPage: page,
    bookmarks: bookmarks,
    lastReadTime: Date.now(),
    lastQuizPage: lastQuizPage !== undefined ? lastQuizPage : existing.lastQuizPage || 0
  };
  localStorage.setItem(KEYS.BOOKS, JSON.stringify(allBooks));
};