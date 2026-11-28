import { createAccountHandler } from '../../YEAH Website/server/accounts.js';

export default { fetch: createAccountHandler(process.env) };
