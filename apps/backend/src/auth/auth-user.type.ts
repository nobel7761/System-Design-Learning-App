import { UserRole } from '../users/schemas/user.schema';
import { Track } from '../curriculum/curriculum.types';

/** Shape of `req.user`, populated by JwtStrategy.validate() on every request. */
export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  allowedTracks: Track[];
  yearsOfExperience?: number;
  background?: string;
}
