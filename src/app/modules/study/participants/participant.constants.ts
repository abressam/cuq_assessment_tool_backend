export enum ParticipantAgeGroup {
  AGE_18_24 = '18-24',
  AGE_25_34 = '25-34',
  AGE_35_44 = '35-44',
  AGE_45_54 = '45-54',
  AGE_55_64 = '55-64',
  AGE_65_PLUS = '65+',
}

export enum ChatbotExperience {
  NEVER = 'never',
  ONCE_OR_A_FEW_TIMES = 'once_or_few_times',
  OCCASIONALLY = 'occasionally',
  FREQUENTLY = 'frequently',
  DAILY = 'daily',
}

export const CHATBOT_EXPERIENCE_LABELS = {
  EN: {
    [ChatbotExperience.NEVER]: 'Never',
    [ChatbotExperience.ONCE_OR_A_FEW_TIMES]: 'Once or a few times',
    [ChatbotExperience.OCCASIONALLY]: 'Occasionally',
    [ChatbotExperience.FREQUENTLY]: 'Frequently',
    [ChatbotExperience.DAILY]: 'Daily',
  },
  'PT-BR': {
    [ChatbotExperience.NEVER]: 'Nunca',
    [ChatbotExperience.ONCE_OR_A_FEW_TIMES]: 'Uma ou poucas vezes',
    [ChatbotExperience.OCCASIONALLY]: 'Ocasionalmente',
    [ChatbotExperience.FREQUENTLY]: 'Frequentemente',
    [ChatbotExperience.DAILY]: 'Diariamente',
  },
} as const;

export function getCounterbalanceOrders(chatbotIds: number[]): number[][] {
  const orders: number[][] = [];

  function permute(remaining: number[], order: number[]): void {
    if (remaining.length === 0) {
      orders.push(order);
      return;
    }

    remaining.forEach((chatbotId, index) => {
      permute(
        [...remaining.slice(0, index), ...remaining.slice(index + 1)],
        [...order, chatbotId],
      );
    });
  }

  permute(chatbotIds, []);
  return orders;
}
