import { makeId } from '../../../shared/ids.js';
import { nowIso } from '../../../shared/time.js';
import type { WeddingWorkspace } from '../../../domain/workspaces/workspace.types.js';

export class CreateWorkspaceCommand {
  execute(ownerUserId: string): WeddingWorkspace {
    const now = nowIso();
    return {
      id: makeId('wed'),
      title: 'Wedding Workspace',
      status: 'active',
      ownerUserIds: [ownerUserId],
      createdAt: now,
      updatedAt: now
    };
  }
}
