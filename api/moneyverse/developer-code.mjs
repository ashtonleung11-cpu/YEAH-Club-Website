import { createDeveloperCodeHandler } from '../../YEAH Website/server/developer-code.js';

export default { fetch: createDeveloperCodeHandler(process.env) };
