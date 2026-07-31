import { Track } from '../curriculum/curriculum.types';
import { UserRole } from '../users/schemas/user.schema';

export interface TrackAccess {
  role: UserRole;
  allowedTracks: Track[];
}

export function canAccessTrack(access: TrackAccess, track: Track): boolean {
  return access.role === 'superadmin' || access.allowedTracks.includes(track);
}
