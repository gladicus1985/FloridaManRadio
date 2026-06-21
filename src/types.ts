export interface Headline {
  id: string;
  title: string;
  summary: string;
  category: 'local' | 'national' | 'global' | 'weather' | 'weird';
  originalSource: string;
  publishedAt: string;
}

export interface NarrationResult {
  headlineId: string;
  headlineTitle: string;
  floridaStyleText: string;
  arrestStory: string;
  audioBase64?: string;
  soundEffect?: string;
  hydrationLevel: number;
  funnyCommentary: string;
}

export interface SoundEffect {
  id: string;
  name: string;
  emoji: string;
  description: string;
  audioUrl?: string; // If playing standard synth/beeps or custom audio
}
