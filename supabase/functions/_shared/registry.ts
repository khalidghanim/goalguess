import type { FootballDataProvider } from './types.ts';
import { ApiFootballProvider } from './api-football.ts';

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
    return this.getActive(); // fallback to active even if unhealthy
  }
}

// ── Singleton factory used by all sync functions ────────────────────────────
export function buildRegistry(): FootballDataProviderRegistry {
  const registry = new FootballDataProviderRegistry();

  const apiKey = Deno.env.get('FOOTBALL_API_KEY');
  if (apiKey) registry.register(new ApiFootballProvider(apiKey));

  const active = Deno.env.get('ACTIVE_FOOTBALL_PROVIDER') ?? 'api-football';
  try {
    registry.setActive(active);
  } catch {
    // If provider not registered (missing API key), keep empty
  }

  return registry;
}

export { type FootballDataProvider };
