export const CUQ_ANSWER_OPTIONS = [
  { value: 1, label: 'Strongly Disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly Agree' },
] as const;

export const CUQ_QUESTIONS = [
  {
    id: 1,
    text: 'The chatbot’s personality was realistic and engaging',
  },
  { id: 2, text: 'The chatbot seemed too robotic' },
  { id: 3, text: 'The chatbot was welcoming during initial setup' },
  { id: 4, text: 'The chatbot seemed very unfriendly' },
  { id: 5, text: 'The chatbot explained its scope and purpose well' },
  { id: 6, text: 'The chatbot gave no indication as to its purpose' },
  { id: 7, text: 'The chatbot was easy to navigate' },
  { id: 8, text: 'It would be easy to get confused when using the chatbot' },
  { id: 9, text: 'The chatbot understood me well' },
  { id: 10, text: 'The chatbot failed to recognise a lot of my inputs' },
  {
    id: 11,
    text: 'Chatbot responses were useful, appropriate and informative',
  },
  { id: 12, text: 'Chatbot responses were irrelevant' },
  { id: 13, text: 'The chatbot coped well with any errors or mistakes' },
  { id: 14, text: 'The chatbot seemed unable to handle any errors' },
  { id: 15, text: 'The chatbot was very easy to use' },
  { id: 16, text: 'The chatbot was very complex' },
] as const;

export type CuqAnswerValue = (typeof CUQ_ANSWER_OPTIONS)[number]['value'];

export interface CuqAnswerRecord {
  questionId: number;
  value: CuqAnswerValue;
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
