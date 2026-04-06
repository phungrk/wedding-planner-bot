import type { WeddingWorkspace } from '../../../domain/workspaces/workspace.types.js';
import type { WeddingProfile } from '../../../domain/profiles/profile.types.js';

export interface WorkspaceSnapshot {
  workspace: WeddingWorkspace;
  profile: WeddingProfile;
}

export class GetWorkspaceSnapshotQuery {
  execute(workspace: WeddingWorkspace, profile: WeddingProfile): WorkspaceSnapshot {
    return { workspace, profile };
  }
}
