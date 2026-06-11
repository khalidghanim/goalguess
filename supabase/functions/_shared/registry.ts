import type { FootballDataProvider } from './types.ts';
import { ApiFootballProvider } from './api-football.ts';
import { FootballDataOrgProvider } from './football-data-org.ts';
import { EspnProvider } from './espn.ts';

export class FootballDataProviderRegistry {
  private providers = new Map<string, FootballDataProvider>();
  private active = '';

  register(provider: FootballDataProvider) {
    this.providers.set(provider.name, provider);
  }

  setActive(name: string) {
    if (!this.providers.has(name)) throw new Error(`Unknown provider: ${name}`);
    this.active = name;
  }

  getActive(): FootballDataProvider {
    const p = this.providers.get(this.active);
    if (!p) throw new Error('No active provider configured');
    return p;
  }

  async fallback(): Promise<FootballDataProvider> {
    const names = [...this.providers.keys()].filter((n) => n !== this.active);
    for (const name of names) {
      const p = this.providers.get(name)!;
      const health = await p.healthCheck().catch(() => ({ healthy: false }));
      if (health.healthy) return p;
    }
    return this.getActive();
  }
}

// ── Singleton factory used by all sync functions ────────────────────────────
export function buildRegistry(): FootballDataProviderRegistry {
  const registry = new FootballDataProviderRegistry();

  // ESPN is always available — no API key required
  registry.register(new EspnProvider());

  const apifootballKey = Deno.env.get('FOOTBALL_API_KEY');
  if (apifootballKey) registry.register(new ApiFootballProvider(apifootballKey));

  const fdorgKey = Deno.env.get('FOOTBALL_DATA_ORG_KEY');
  if (fdorgKey) registry.register(new FootballDataOrgProvider(fdorgKey));

  const active = Deno.env.get('ACTIVE_FOOTBALL_PROVIDER') ?? 'espn';

  try {
    registry.setActive(active);
  } catch {
    // Explicit provider not registered — fall back to ESPN
    registry.setActive('espn');
  }

  return registry;
}

export { type FootballDataProvider };
