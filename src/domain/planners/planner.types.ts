export type PlannerPersonaId = 'modern' | 'traditional' | 'romantic' | 'budget-conscious';

export interface PlannerPersona {
  id: PlannerPersonaId;
  displayName: string;
  styleLabel: string;
  planningPrinciples: string[];
  active: boolean;
}
