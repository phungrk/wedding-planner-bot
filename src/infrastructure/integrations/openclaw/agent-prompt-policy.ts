import type { PlannerPersona } from '../../../domain/planners/planner.types.js';

export function buildPlannerPromptPolicy(persona: PlannerPersona): string {
  return [
    `Planner persona: ${persona.displayName}`,
    `Style: ${persona.styleLabel}`,
    `Principles: ${persona.planningPrinciples.join(', ')}`
  ].join('\n');
}
