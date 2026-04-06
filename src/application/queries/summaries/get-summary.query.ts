import type { WeddingProfile } from '../../../domain/profiles/profile.types.js';
import type { PlannerPersona } from '../../../domain/planners/planner.types.js';

export class GetSummaryQuery {
  execute(profile: WeddingProfile, planner: PlannerPersona): { summary: string } {
    return {
      summary: [
        '# Wedding Summary',
        '',
        `- Planner: ${planner.displayName}`,
        `- City: ${profile.city ?? 'chưa rõ'}`,
        `- Event month: ${profile.eventMonth ?? 'chưa rõ'}`,
        `- Budget: ${profile.budgetTarget ? `${Math.round(profile.budgetTarget / 1_000_000)} ${profile.budgetCurrency}` : 'chưa rõ'}`,
        `- Guest target: ${profile.guestTarget ?? 'chưa rõ'}`
      ].join('\n')
    };
  }
}
