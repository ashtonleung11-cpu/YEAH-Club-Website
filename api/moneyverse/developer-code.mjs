import { createDeveloperCodeHandler } from '../../YEI Club Website/server/developer-code.js';

export default { fetch: createDeveloperCodeHandler(process.env) };
