import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import nodemailer from 'nodemailer';
import pg from 'pg';

const { Pool } = pg;
const verificationSeconds = 60 * 60;

export const accountRateLimit = {
  enabled: true,
  storage: 'database',
  window: 60,
  max: 60,
  customRules: {
    '/sign-up/email': { window: 60, max: 6 },
    '/sign-in/email': { window: 60, max: 10 },
    '/send-verification-email': { window: 300, max: 4 },
  },
};

class AccountSetupError extends Error {}

function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new AccountSetupError(`Set ${name} to enable YEAH accounts.`);
  return value;
}

export function getSiteOrigin(env) {
  const domain = env.VERCEL_ENV === 'production'
    ? env.VERCEL_PROJECT_PRODUCTION_URL
    : env.VERCEL_URL;
  try {
    const url = new URL(env.APP_URL || (domain ? `https://${domain}` : ''));
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash
      || (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:' && !env.VERCEL))) {
      throw new Error('Invalid origin');
    }
    return url.origin;
  } catch {
    throw new AccountSetupError('Set APP_URL to the public site origin or a local development origin.');
  }
}

export function openAccountDatabase(env) {
  const database = new Pool({
    connectionString: required(env, 'DATABASE_URL'),
    max: 3,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  });
  database.on('error', () => console.error('YEAH account database connection closed unexpectedly.'));
  return database;
}

export function openAccountMail(env) {
  const port = Number(required(env, 'SMTP_PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new AccountSetupError('Set a valid SMTP_PORT.');
  const sender = required(env, 'EMAIL_FROM');
  const mail = nodemailer.createTransport({
    host: required(env, 'SMTP_HOST'),
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: required(env, 'SMTP_USER'), pass: required(env, 'SMTP_PASS') },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
  });
  return { sender, mail };
}

function createAccounts(env, getDatabase) {
  const origin = getSiteOrigin(env);
  const secret = required(env, 'BETTER_AUTH_SECRET');
  if (secret.length < 32) throw new AccountSetupError('Set a random BETTER_AUTH_SECRET of at least 32 characters.');
  const { sender, mail } = openAccountMail(env);

  return betterAuth({
    appName: 'YEAH Club',
    baseURL: origin,
    secret,
    database: getDatabase(),
    logger: { disabled: true },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 15,
      maxPasswordLength: 128,
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: verificationSeconds,
      async sendVerificationEmail({ user, url }) {
        try {
          await mail.sendMail({
            from: sender,
            to: user.email,
            subject: 'Verify your YEAH Club email',
            text: `Welcome to YEAH Club.\n\nVerify your email using this link within one hour:\n${url}\n\nIf you did not request a YEAH account, you can ignore this email.`,
          });
        } catch {
          console.error('YEAH verification email delivery failed.');
          throw new APIError('SERVICE_UNAVAILABLE', {
            code: 'VERIFICATION_EMAIL_UNAVAILABLE',
            message: 'Verification email is temporarily unavailable.',
          });
        }
      },
    },
    rateLimit: accountRateLimit,
    advanced: {
      cookiePrefix: 'yei',
      useSecureCookies: origin.startsWith('https:'),
      ipAddress: { ipAddressHeaders: [env.VERCEL ? 'x-vercel-forwarded-for' : 'x-yei-client-ip'] },
    },
  });
}

const accountRoutes = new Map([
  ['/api/auth/sign-up/email', 'POST'],
  ['/api/auth/sign-in/email', 'POST'],
  ['/api/auth/send-verification-email', 'POST'],
  ['/api/auth/verify-email', 'GET'],
  ['/api/auth/get-session', 'GET'],
  ['/api/auth/sign-out', 'POST'],
]);

const accountHeaders = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
};

export function createAccountService(env) {
  let accounts, database;
  const getDatabase = () => database ??= openAccountDatabase(env);
  const getAccounts = () => accounts ??= createAccounts(env, getDatabase);
  const developerEmail = env.YEAH_DEVELOPER_EMAIL?.trim().toLowerCase();

  async function getSignedInUser(request) {
    if (!request.headers.has('cookie')) return null;
    const session = await getAccounts().api.getSession({
      headers: request.headers,
      query: { disableCookieCache: true, disableRefresh: true },
    });
    return session?.user ?? null;
  }

  async function getDeveloperRole(request) {
    const user = await getSignedInUser(request);
    if (!user) return 'signed-out';
    return developerEmail && user.emailVerified === true && user.email.toLowerCase() === developerEmail
      ? 'developer' : 'member';
  }

  async function handle(request) {
    const path = new URL(request.url).pathname;
    const allowed = accountRoutes.get(path);
    if (!allowed) return Response.json({ code: 'NOT_FOUND' }, { status: 404, headers: accountHeaders });
    if (request.method !== allowed) return Response.json({ code: 'METHOD_NOT_ALLOWED' }, {
      status: 405,
      headers: { ...accountHeaders, Allow: allowed },
    });
    try {
      const response = await getAccounts().handler(request);
      const headers = new Headers(response.headers);
      for (const [name, value] of Object.entries(accountHeaders)) headers.set(name, value);
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      if (!(error instanceof AccountSetupError)) console.error('YEAH account request failed.');
      return Response.json({ code: 'ACCOUNT_SERVICE_UNAVAILABLE', message: 'Account service is temporarily unavailable.' }, {
        status: 503,
        headers: accountHeaders,
      });
    }
  }

  return { handle, getDatabase, getSignedInUser, getDeveloperRole };
}

export function createAccountHandler(env) {
  return createAccountService(env).handle;
}
