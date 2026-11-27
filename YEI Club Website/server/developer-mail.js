import { handleSchedule } from '@vercel/schedules';
import { getSiteOrigin, openAccountDatabase, openAccountMail } from './accounts.js';
import { developerCodeExpiry, developerCodeSecret, developerHour, formatDeveloperCode } from './developer-code.js';

const codeSchedule = 'moneyverse-developer-code';

async function sendScheduledDeveloperCode({ name, scheduledAt }, env) {
  if (env.VERCEL_ENV !== 'production' || name !== codeSchedule) return 'skipped';
  const hour = developerHour(scheduledAt.getTime());
  if (hour !== developerHour()) return 'expired';
  const recipient = env.MONEYVERSE_DEVELOPER_EMAIL?.trim();
  const secret = developerCodeSecret(env);
  if (!recipient || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(recipient) || !secret) {
    throw new Error('Developer code delivery settings are missing.');
  }

  const site = new URL('/moneyverse/index.html', getSiteOrigin(env));
  const { sender, mail } = openAccountMail(env);
  const database = openAccountDatabase(env);
  let client;
  try {
    client = await database.connect();
    await client.query('BEGIN');
    // Serialize scheduled deliveries and manual retries, including initial table creation.
    await client.query('SELECT pg_advisory_xact_lock(934686021)');
    if (hour !== developerHour()) {
      await client.query('ROLLBACK');
      return 'expired';
    }
    await client.query('CREATE TABLE IF NOT EXISTS moneyverse_code_delivery (code_hour bigint PRIMARY KEY)');
    const pending = await client.query(
      'INSERT INTO moneyverse_code_delivery (code_hour) VALUES ($1) ON CONFLICT DO NOTHING',
      [hour],
    );
    if (!pending.rowCount) {
      await client.query('COMMIT');
      return 'already sent';
    }

    const code = formatDeveloperCode(secret, hour);
    const expires = new Date(developerCodeExpiry(hour)).toUTCString();
    const sent = await mail.sendMail({
      from: sender,
      to: recipient,
      subject: 'Your MONEYVERSE developer code',
      messageId: `<moneyverse-developer-${hour}@${site.hostname}>`,
      text: `Your MONEYVERSE developer code is:

${code}

It expires at ${expires}.

Open ${site.href}, start or resume a run, then select Pause and Enter developer code. This unlocks bug-testing tools in a separate test save.`,
    });
    if (sent.accepted?.length !== 1) throw new Error('The mail provider did not accept the developer code.');
    await client.query('COMMIT');
    return 'sent';
  } catch (error) {
    await client?.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client?.release();
    mail.close();
    await database.end();
  }
}

export const handleHourlyDelivery = handleSchedule(async metadata => {
  try {
    const result = await sendScheduledDeveloperCode(metadata, process.env);
    console.info(`MONEYVERSE developer code delivery ${result}`);
  } catch (error) {
    const code = /^[A-Z0-9]+$/.test(error?.code ?? '') ? ` (${error.code})` : '';
    console.error(`MONEYVERSE developer code delivery failed${code}`);
    throw new Error('MONEYVERSE developer code delivery failed.');
  }
});
