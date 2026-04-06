export interface Participant {
  id: string;
  workspaceId: string;
  userId: string;
  role: 'bride' | 'groom' | 'family' | 'planner' | 'viewer';
  invitationStatus: 'pending' | 'accepted' | 'declined';
}
