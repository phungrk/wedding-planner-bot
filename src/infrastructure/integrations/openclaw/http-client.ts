export interface OpenClawBridgeConfig {
  baseUrl: string;
  token: string;
}

export class OpenClawWeddingPlannerClient {
  constructor(private readonly config: OpenClawBridgeConfig) {}

  private async request<T>(pathname: string, init?: RequestInit): Promise<T> {
    const response = await fetch(new URL(pathname, this.config.baseUrl), {
      ...init,
      headers: {
        'content-type': 'application/json',
        'x-openclaw-token': this.config.token,
        ...(init?.headers ?? {})
      }
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Wedding Planner bridge error ${response.status}: ${text}`);
    }

    return response.json() as Promise<T>;
  }

  ensureWorkspaceForSession(input: {
    sessionKey: string;
    ownerUserId: string;
    title?: string;
    transport?: 'telegram' | 'web' | 'internal';
    kind?: 'dm' | 'group' | 'topic';
  }) {
    return this.request('/openclaw/ensure-workspace', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  }

  getWorkspaceBySession(sessionKey: string) {
    return this.request(`/openclaw/session/${encodeURIComponent(sessionKey)}/workspace`);
  }

  updateProfileBySession(input: {
    sessionKey: string;
    patch: {
      city?: string | null;
      eventMonth?: string | null;
      datePrecision?: 'month-only' | 'exact' | 'unknown';
      budgetTarget?: number | null;
      budgetCurrency?: string;
      guestTarget?: number | null;
    };
  }) {
    return this.request('/openclaw/session/update-profile', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  }

  getSummaryBySession(input: {
    sessionKey: string;
    personaId?: 'modern' | 'romantic' | 'budget-conscious';
  }) {
    return this.request('/openclaw/session/get-summary', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  }

  bindSession(input: {
    sessionKey: string;
    workspaceId: string;
    userId?: string;
    transport?: 'telegram' | 'web' | 'internal';
    kind?: 'dm' | 'group' | 'topic';
  }) {
    return this.request('/openclaw/bind-session', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  }
}
