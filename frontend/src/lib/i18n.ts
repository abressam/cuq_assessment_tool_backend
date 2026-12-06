import type { AgeGroup, StudyLanguage } from './types';

// Participant-facing text follows the study's language (EN or PT-BR).
// The researcher area is in Brazilian Portuguese.

const PT = {
  invitation: 'Convite para participar',
  consentTitle: 'Termo de consentimento',
  consentCheck: 'Li o termo e concordo em participar deste estudo.',
  consentRequired: 'Marque a caixa de concordância para continuar.',
  continue: 'Continuar',
  aboutYou: 'Sobre você',
  aboutYouHint: 'Duas perguntas rápidas. As respostas são anônimas.',
  ageGroup: 'Faixa etária',
  experience: 'Com que frequência você usa chatbots?',
  select: 'Selecione',
  profileRequired: 'Responda as duas perguntas para continuar.',
  chatbotOf: (i: number, n: number) => `Chatbot ${i} de ${n}`,
  task: 'Tarefa',
  useChatbot: (name: string) => `Use o ${name}`,
  openInNewTab: 'Abra o chatbot em uma nova aba, use-o e depois volte aqui.',
  openChatbot: 'Abrir o chatbot',
  readyForQuestions: 'Já usei, responder o questionário',
  howMuchAgree: 'Quanto você concorda?',
  rateEach: (name: string) => `Avalie cada afirmação sobre o ${name}.`,
  answered: (n: number) => `${n} de 16 respondidas`,
  missing: (n: number) => `Faltam ${n} ${n > 1 ? 'itens' : 'item'}. Eles estão destacados acima.`,
  submitNext: 'Enviar e ir para o próximo chatbot',
  submit: 'Enviar respostas',
  sending: 'Enviando…',
  thanks: 'Obrigado pela participação!',
  thanksBody: 'Suas respostas foram registradas. Você já pode fechar esta página.',
  progress: 'Progresso',
  consentStep: 'Consentimento',
  profileStep: 'Perfil',
  doneStep: 'Fim',
  loading: 'Carregando…',
  notFound: 'Estudo não encontrado. Confira o link que você recebeu.',
  sessionLost: 'Sua sessão expirou. Recomece pelo link do estudo.',
  restart: 'Recomeçar',
  objective: 'Objetivo',
  experienceLabels: {
    never: 'Nunca',
    once_or_few_times: 'Uma ou poucas vezes',
    occasionally: 'Ocasionalmente',
    frequently: 'Frequentemente',
    daily: 'Diariamente',
  } as Record<string, string>,
  ageLabel: (a: AgeGroup) => (a === '65+' ? '65 anos ou mais' : `${a.replace('-', ' a ')} anos`),
};

const EN: typeof PT = {
  invitation: 'Invitation to participate',
  consentTitle: 'Consent form',
  consentCheck: 'I have read the form and agree to take part in this study.',
  consentRequired: 'Tick the agreement box to continue.',
  continue: 'Continue',
  aboutYou: 'About you',
  aboutYouHint: 'Two quick questions. Your answers are anonymous.',
  ageGroup: 'Age group',
  experience: 'How often do you use chatbots?',
  select: 'Select',
  profileRequired: 'Answer both questions to continue.',
  chatbotOf: (i, n) => `Chatbot ${i} of ${n}`,
  task: 'Task',
  useChatbot: (name) => `Use ${name}`,
  openInNewTab: 'Open the chatbot in a new tab, use it, then come back here.',
  openChatbot: 'Open the chatbot',
  readyForQuestions: 'I have used it, answer the questionnaire',
  howMuchAgree: 'How much do you agree?',
  rateEach: (name) => `Rate each statement about ${name}.`,
  answered: (n) => `${n} of 16 answered`,
  missing: (n) => `${n} ${n > 1 ? 'items are' : 'item is'} missing. They are highlighted above.`,
  submitNext: 'Submit and go to the next chatbot',
  submit: 'Submit answers',
  sending: 'Sending…',
  thanks: 'Thank you for taking part!',
  thanksBody: 'Your answers have been recorded. You can close this page now.',
  progress: 'Progress',
  consentStep: 'Consent',
  profileStep: 'Profile',
  doneStep: 'Done',
  loading: 'Loading…',
  notFound: 'Study not found. Check the link you received.',
  sessionLost: 'Your session has expired. Start again from the study link.',
  restart: 'Start again',
  objective: 'Objective',
  experienceLabels: {
    never: 'Never',
    once_or_few_times: 'Once or a few times',
    occasionally: 'Occasionally',
    frequently: 'Frequently',
    daily: 'Daily',
  },
  ageLabel: (a) => (a === '65+' ? '65 or older' : `${a.replace('-', ' to ')}`),
};

export type ParticipantText = typeof PT;

export function participantText(language: StudyLanguage | undefined): ParticipantText {
  return language === 'EN' ? EN : PT;
}

/** Researcher-side labels for the backend's enum values. */
export const EXPERIENCE_PT: Record<string, string> = PT.experienceLabels;
export const DESIGN_PT: Record<string, string> = {
  simple: 'Simples',
  comparative: 'Comparativo',
};
export const LANGUAGE_PT: Record<string, string> = {
  EN: 'Inglês',
  'PT-BR': 'Português (Brasil)',
};
