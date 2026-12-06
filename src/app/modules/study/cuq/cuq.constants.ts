export const CUQ_ANSWER_OPTIONS = [
  { value: 1 },
  { value: 2 },
  { value: 3 },
  { value: 4 },
  { value: 5 },
] as const;

const CUQ_ANSWER_LABELS = {
  EN: [
    'Strongly Disagree',
    'Disagree',
    'Neutral',
    'Agree',
    'Strongly Agree',
  ],
  'PT-BR': [
    'Discordo totalmente',
    'Discordo',
    'Neutro',
    'Concordo',
    'Concordo totalmente',
  ],
} as const;

export const CUQ_QUESTIONS = [
  {
    id: 1,
    text: {
      EN: 'The chatbot’s personality was realistic and engaging',
      'PT-BR': 'A personalidade do chatbot era realista e envolvente.',
    },
  },
  {
    id: 2,
    text: {
      EN: 'The chatbot seemed too robotic',
      'PT-BR': 'O chatbot parecia robótico demais.',
    },
  },
  {
    id: 3,
    text: {
      EN: 'The chatbot was welcoming during initial setup',
      'PT-BR': 'O chatbot foi acolhedor durante a configuração inicial.',
    },
  },
  {
    id: 4,
    text: {
      EN: 'The chatbot seemed very unfriendly',
      'PT-BR': 'O chatbot parecia muito pouco amigável.',
    },
  },
  {
    id: 5,
    text: {
      EN: 'The chatbot explained its scope and purpose well',
      'PT-BR': 'O chatbot explicou bem seu escopo e propósito.',
    },
  },
  {
    id: 6,
    text: {
      EN: 'The chatbot gave no indication as to its purpose',
      'PT-BR': 'O chatbot não indicou qual era seu propósito.',
    },
  },
  {
    id: 7,
    text: {
      EN: 'The chatbot was easy to navigate',
      'PT-BR': 'Era fácil navegar pelo chatbot.',
    },
  },
  {
    id: 8,
    text: {
      EN: 'It would be easy to get confused when using the chatbot',
      'PT-BR': 'Seria fácil se confundir ao usar o chatbot.',
    },
  },
  {
    id: 9,
    text: {
      EN: 'The chatbot understood me well',
      'PT-BR': 'O chatbot me compreendeu bem.',
    },
  },
  {
    id: 10,
    text: {
      EN: 'The chatbot failed to recognise a lot of my inputs',
      'PT-BR': 'O chatbot não reconheceu muitas das minhas mensagens.',
    },
  },
  {
    id: 11,
    text: {
      EN: 'Chatbot responses were useful, appropriate and informative',
      'PT-BR':
        'As respostas do chatbot foram úteis, apropriadas e informativas.',
    },
  },
  {
    id: 12,
    text: {
      EN: 'Chatbot responses were irrelevant',
      'PT-BR': 'As respostas do chatbot foram irrelevantes.',
    },
  },
  {
    id: 13,
    text: {
      EN: 'The chatbot coped well with any errors or mistakes',
      'PT-BR': 'O chatbot lidou bem com erros ou enganos.',
    },
  },
  {
    id: 14,
    text: {
      EN: 'The chatbot seemed unable to handle any errors',
      'PT-BR': 'O chatbot pareceu incapaz de lidar com erros.',
    },
  },
  {
    id: 15,
    text: {
      EN: 'The chatbot was very easy to use',
      'PT-BR': 'O chatbot era muito fácil de usar.',
    },
  },
  {
    id: 16,
    text: {
      EN: 'The chatbot was very complex',
      'PT-BR': 'O chatbot era muito complexo.',
    },
  },
] as const;

export type CuqAnswerValue = (typeof CUQ_ANSWER_OPTIONS)[number]['value'];
export type CuqLanguage = keyof typeof CUQ_ANSWER_LABELS;

export interface CuqAnswerRecord {
  questionId: number;
  value: CuqAnswerValue;
}

export function getCuqQuestions(language: CuqLanguage) {
  return CUQ_QUESTIONS.map(({ id, text }) => ({ id, text: text[language] }));
}

export function getCuqAnswerOptions(language: CuqLanguage) {
  return CUQ_ANSWER_OPTIONS.map(({ value }) => ({
    value,
    label: CUQ_ANSWER_LABELS[language][value - 1],
  }));
}

export function calculateCuqScore(answers: CuqAnswerRecord[]): {
  positiveScore: number;
  negativeScore: number;
  points: number;
  score: number;
} {
  const positiveScore = answers
    .filter(({ questionId }) => questionId % 2 === 1)
    .reduce((sum, { value }) => sum + value, 0);
  const negativeScore = answers
    .filter(({ questionId }) => questionId % 2 === 0)
    .reduce((sum, { value }) => sum + value, 0);
  const points = positiveScore - 8 + (40 - negativeScore);

  return {
    positiveScore,
    negativeScore,
    points,
    score: Number(((points / 64) * 100).toFixed(2)),
  };
}

export function randomizeCuqQuestions<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}
