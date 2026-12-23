import { PassThrough } from 'node:stream';
import { pino } from 'pino';
import pretty from 'pino-pretty';
import { describe, expect, it } from 'vitest';
import { passwordResetMessage } from '../modules/identity/emails.ts';
import { createFakeEmailProvider } from './email.ts';

const LINK = 'http://localhost:5173/reset-password?token=abc-DEF_123';

describe('createFakeEmailProvider', () => {
  it('prints the link alone on its line in the development terminal', async () => {
    const terminal = new PassThrough();
    const logger = pino(pretty({ destination: terminal, colorize: true }));

    await createFakeEmailProvider(logger).send(
      passwordResetMessage('ada@example.test', 'Ada', LINK),
    );
    const printed = await new Promise<string>((resolve) =>
      terminal.once('data', (chunk: Buffer) => resolve(chunk.toString())),
    );

    // Copied or clicked, the link must not carry the text after it (it made fresh links fail).
    expect(printed.split('\n').map((line) => line.trim())).toContain(LINK);
    expect(printed).not.toContain('\\n');
    expect(printed).toContain('ada@example.test');
  });

  it('keeps messages in memory and logs nothing without a logger', async () => {
    const email = createFakeEmailProvider();
    const message = passwordResetMessage('ada@example.test', 'Ada', LINK);
    await email.send(message);
    expect(email.lastTo('ada@example.test')).toEqual(message);
  });
});
