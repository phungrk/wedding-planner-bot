export interface WeddingWorkspace {
  id: string;
  title: string;
  status: 'draft' | 'active' | 'archived';
  ownerUserIds: string[];
  createdAt: string;
  updatedAt: string;
}
