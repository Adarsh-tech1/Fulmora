import { beforeEach, describe, expect, it, vi } from 'vitest';

const axiosInstance = vi.hoisted(() => ({
  post: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock('axios', () => ({
  default: { create: vi.fn(() => axiosInstance) },
}));

import { refreshAccessToken } from './api.js';

describe('refreshAccessToken', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shares an in-flight refresh request and allows a later refresh', async () => {
    let resolveRefresh;
    axiosInstance.post.mockImplementation(() => new Promise((resolve) => {
      resolveRefresh = resolve;
    }));

    const first = refreshAccessToken();
    const second = refreshAccessToken();
    expect(axiosInstance.post).toHaveBeenCalledTimes(1);

    resolveRefresh({ data: { data: { accessToken: 'access-token' } } });
    await expect(Promise.all([first, second])).resolves.toEqual(['access-token', 'access-token']);

    axiosInstance.post.mockResolvedValueOnce({ data: { data: { accessToken: 'next-token' } } });
    await expect(refreshAccessToken()).resolves.toBe('next-token');
    expect(axiosInstance.post).toHaveBeenCalledTimes(2);
  });
});
