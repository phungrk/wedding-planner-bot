import { GetSummaryQuery } from '../../../application/queries/summaries/get-summary.query.js';
import { GetWorkspaceSnapshotQuery } from '../../../application/queries/workspaces/get-workspace-snapshot.query.js';
import { UpdateWeddingProfileCommand } from '../../../application/commands/profiles/update-wedding-profile.command.js';
import type { PlannerPersona } from '../../../domain/planners/planner.types.js';
import type { WeddingProfile } from '../../../domain/profiles/profile.types.js';
import type { WeddingWorkspace } from '../../../domain/workspaces/workspace.types.js';

export class OpenClawToolsFacade {
  private readonly getSummaryQuery = new GetSummaryQuery();
  private readonly getWorkspaceSnapshotQuery = new GetWorkspaceSnapshotQuery();
  private readonly updateWeddingProfileCommand = new UpdateWeddingProfileCommand();

  getWorkspaceSnapshot(workspace: WeddingWorkspace, profile: WeddingProfile) {
    return this.getWorkspaceSnapshotQuery.execute(workspace, profile);
  }

  updateWeddingProfile(current: WeddingProfile, patch: Partial<WeddingProfile>) {
    return this.updateWeddingProfileCommand.execute(current, patch);
  }

  getSummary(profile: WeddingProfile, planner: PlannerPersona) {
    return this.getSummaryQuery.execute(profile, planner);
  }
}
