import { nowIso } from '../../../shared/time.js';
import type { WeddingProfile } from '../../../domain/profiles/profile.types.js';

export class UpdateWeddingProfileCommand {
  execute(current: WeddingProfile, patch: Partial<WeddingProfile>): WeddingProfile {
    return {
      ...current,
      ...patch,
      updatedAt: nowIso()
    };
  }
}
