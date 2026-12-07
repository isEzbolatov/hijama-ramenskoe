import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: {
    getOptionalMasterSession: vi.fn(),
    authenticateMaster: vi.fn(),
    createAdminSession: vi.fn(),
    setAdminSessionCookie: vi.fn()
  }
}));

vi.mock("@/server/auth", () => mockAuth);

import { POST } from "@/app/api/dev/quick-admin-login/route";

describe("POST /api/dev/quick-admin-login fail-closed guards", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.getOptionalMasterSession.mockResolvedValue(null);
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("returns 404 in production without touching auth", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    const req = new Request("http://127.0.0.1:3006/api/dev/quick-admin-login", {
      method: "POST",
      headers: { host: "127.0.0.1:3006" }
    });
    const res = await POST(req);
    expect(res.status).toBe(404);
    expect(mockAuth.authenticateMaster).not.toHaveBeenCalled();
  });

  it("returns 403 for non-loopback host in development", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    const req = new Request("http://evil.example.com/api/dev/quick-admin-login", {
      method: "POST",
      headers: { host: "evil.example.com" }
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockAuth.authenticateMaster).not.toHaveBeenCalled();
  });

  it("creates admin session on loopback in development using env credentials", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    process.env.SEED_ADMIN_LOGIN = "master";
    process.env.SEED_ADMIN_PASSWORD = "dev_test_password";
    mockAuth.authenticateMaster.mockResolvedValue({ masterId: "m1", slug: "ramenskoe", displayName: "Кабинет" });
    mockAuth.createAdminSession.mockResolvedValue({ rawToken: "tok123", expiresAt: new Date(Date.now() + 3600_000) });

    const req = new Request("http://127.0.0.1:3006/api/dev/quick-admin-login", {
      method: "POST",
      headers: { host: "127.0.0.1:3006" }
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockAuth.authenticateMaster).toHaveBeenCalledWith({
      login: "master",
      password: "dev_test_password"
    });
    expect(mockAuth.setAdminSessionCookie).toHaveBeenCalledTimes(1);
  });
});
