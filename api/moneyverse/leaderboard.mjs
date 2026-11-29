import { createLeaderboardHandler } from '../../YEAH Website/server/leaderboard.js';

export default { fetch: createLeaderboardHandler(process.env) };
