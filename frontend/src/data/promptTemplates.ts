import { PromptTemplate } from '@/types';

export const promptTemplates: PromptTemplate[] = [
  {
    id: 'content-brief',
    name: 'Product Launch Brief',
    description: 'Short marketing copy for a new product release.',
    prompt:
      'Write a 120-word launch announcement for a new productivity app named "FocusWave". Highlight its AI-assisted planning, cross-device sync, and weekly review dashboard. Tone: energetic yet professional.',
  },
  {
    id: 'audio-outline',
    name: 'Podcast Intro Outline',
    description: 'Structure for spoken audio content.',
    prompt:
      'Draft a 45-second podcast intro script introducing a series on creative entrepreneurship. Include greeting, show purpose, guest highlight placeholder, and a CTA to subscribe.',
  },
  {
    id: 'image-style',
    name: 'Moodboard Shot List',
    description: 'Visual direction for generated imagery.',
    prompt:
      'Create five bullet points describing photo references for an autumn-themed lifestyle shoot: palette, lighting, wardrobe, framing, and props.',
  },
  {
    id: 'data-spec',
    name: 'Structured JSON Spec',
    description: 'Example metadata for downstream automation.',
    prompt:
      'Return a JSON object with keys: "title", "summary", "tags" (array of three keywords), and "estimated_effort_hours". Content should outline a tutorial for building a personal knowledge base.',
  },
];
