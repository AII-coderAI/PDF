export interface VocabularyItem {
  word: string;
  definition: string;
  phonetic?: string;
  example?: string;
  translation?: string; // For sentence translation
  lookupCount: number;
  lastReviewDate: number; // Timestamp
  nextReviewDate: number; // Timestamp
  isSentence: boolean;
  context?: string; // The sentence where the word was found
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number; // Index 0-3
  explanation: string;
}

export interface AppSettings {
  apiKey: string;
  translationModel: string;
  quizModel: string;
}