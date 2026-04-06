export interface MemoryPromotionRule {
  factType: string;
  promoteToCanonicalState: boolean;
}

export const DEFAULT_MEMORY_PROMOTION_RULES: MemoryPromotionRule[] = [
  { factType: 'wedding-date', promoteToCanonicalState: true },
  { factType: 'budget-target', promoteToCanonicalState: true },
  { factType: 'guest-target', promoteToCanonicalState: true },
  { factType: 'tone-preference', promoteToCanonicalState: false }
];
