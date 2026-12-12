import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const database = vi.hoisted(() => ({ isDatabaseReady: vi.fn() }));
vi.mock('../src/config/database.js', () => database);

import { app } from '../src/app.js';
import { env } from '../src/config/env.js';

describe('health and CORS reporting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reports a successful database check', async () => {
    database.isDatabaseReady.mockReturnValue(true);

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: { status: 'ok', database: 'connected' },
    });
  });

  it('reports unavailable MongoDB readiness without exposing connection details', async () => {
    database.isDatabaseReady.mockReturnValue(false);

    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      data: {
        status: 'degraded',
        database: 'unavailable',
        databaseError: { code: 'MONGODB_UNAVAILABLE' },
      },
    });
  });

  it('allows the configured frontend origin and credentialed JSON preflight', async () => {
    const origin = env.FRONTEND_ORIGIN.split(',')[0].trim();

    const response = await request(app)
      .options('/api/v1/auth/register')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-headers']).toContain('content-type');
  });
});
