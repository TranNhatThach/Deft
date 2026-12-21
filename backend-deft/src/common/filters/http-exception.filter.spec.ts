import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function createHostMock() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();

  it('preserves HttpException status and message (happy path)', () => {
    const { host, status, json } = createHostMock();
    filter.catch(new HttpException({ message: 'Bad input' }, HttpStatus.BAD_REQUEST), host);
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400, message: 'Bad input' }));
  });

  it('maps Prisma P2002 to 409 Conflict', () => {
    const { host, status } = createHostMock();
    filter.catch({ code: 'P2002' }, host);
    expect(status).toHaveBeenCalledWith(409);
  });

  it('maps Prisma P2025 to 404 Not Found', () => {
    const { host, status } = createHostMock();
    filter.catch({ code: 'P2025' }, host);
    expect(status).toHaveBeenCalledWith(404);
  });

  it('maps Prisma P2023, P2003, P2000 and numeric overflow 22003 to 400 Bad Request', () => {
    for (const err of [{ code: 'P2023' }, { code: 'P2003' }, { code: 'P2000' }, { code: '22003' }, { meta: { code: '22003' } }]) {
      const { host, status } = createHostMock();
      filter.catch(err, host);
      expect(status).toHaveBeenCalledWith(400);
    }
  });

  it('sanitizes unknown internal errors to 500 without leaking SQL or stack traces', () => {
    const { host, status, json } = createHostMock();
    filter.catch(new Error('SELECT * FROM users WHERE password_hash = secret'), host);
    expect(status).toHaveBeenCalledWith(500);
    const body = json.mock.calls[0][0];
    expect(JSON.stringify(body)).not.toContain('password_hash');
    expect(JSON.stringify(body)).not.toContain('SELECT');
    expect(body.stack).toBeUndefined();
  });
});
