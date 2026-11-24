import { createAccountHandler } from '../../server/accounts.js';

export default { fetch: createAccountHandler(process.env) };
