export interface ReminderSyncRecord {
  reminderId: string;
  workspaceId: string;
  cronJobId?: string;
  status: 'pending' | 'synced' | 'failed';
}
