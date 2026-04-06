export interface WeddingProfile {
  workspaceId: string;
  city: string | null;
  eventMonth: string | null;
  datePrecision: 'month-only' | 'exact' | 'unknown';
  budgetTarget: number | null;
  budgetCurrency: string;
  guestTarget: number | null;
  updatedAt: string;
}
