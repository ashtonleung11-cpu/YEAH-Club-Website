import { createClubHandler } from '../../YEAH Website/server/club.js';

export default { fetch: createClubHandler(process.env) };
