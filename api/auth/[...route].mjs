import { createAccountHandler } from '../../YEI Club Website/server/accounts.js';

export default { fetch: createAccountHandler(process.env) };
