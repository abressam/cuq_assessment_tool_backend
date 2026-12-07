import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';

function service(env: Record<string, string>) {
  const config = {
    get: (key: string) => env[key],
    getOrThrow: (key: string) => {
      if (!env[key]) throw new Error(`missing ${key}`);
      return env[key];
    },
  } as unknown as ConfigService;
  return new MailService(config);
}

describe('MailService', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('posts one HTML email to Brevo with the API key header', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    global.fetch = fetchMock as unknown as typeof fetch;

    await service({
      BREVO_API_KEY: 'key-1',
      MAIL_FROM: 'cuq@example.com',
    }).sendPasswordReset(
      { email: 'ana@pucpr.br', name: 'Ana <b>' },
      'https://cuq-lab.onrender.com/reset-password?token=abc',
      'pt',
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((init.headers as Record<string, string>)['api-key']).toBe('key-1');
    const body = JSON.parse(init.body as string);
    expect(body.sender).toEqual({ email: 'cuq@example.com', name: 'CUQ Lab' });
    expect(body.to).toEqual([{ email: 'ana@pucpr.br', name: 'Ana <b>' }]);
    expect(body.subject).toBe('Redefinir sua senha do CUQ Lab');
    expect(body.htmlContent).toContain('reset-password?token=abc');
    expect(body.htmlContent).toContain('Ana &#60;b&#62;');
    expect(body.textContent).toBeUndefined();
  });

  it('throws when Brevo refuses the message', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({
        ok: false,
        status: 401,
        text: () => Promise.resolve('unauthorized'),
      }) as unknown as typeof fetch;

    await expect(
      service({
        BREVO_API_KEY: 'bad',
        MAIL_FROM: 'cuq@example.com',
      }).sendPasswordReset(
        { email: 'a@b.c', name: 'A' },
        'https://x/reset-password?token=t',
        'en',
      ),
    ).rejects.toThrow('Brevo returned 401');
  });

  it('logs the link instead of sending when no API key is set', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    await service({}).sendPasswordReset(
      { email: 'a@b.c', name: 'A' },
      'https://x/r?token=t',
      'en',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
