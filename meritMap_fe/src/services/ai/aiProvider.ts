import { AIProviderInterface } from './aiTypes';

export class AIProviderRegistry {
  private static providers: Map<string, AIProviderInterface> = new Map();
  private static activeProviderName = 'demo';

  public static registerProvider(name: string, provider: AIProviderInterface): void {
    this.providers.set(name.toLowerCase(), provider);
  }

  public static getActiveProvider(): AIProviderInterface {
    const provider = this.providers.get(this.activeProviderName.toLowerCase());
    if (!provider) {
      throw new Error(`AI Provider "${this.activeProviderName}" not found in registry.`);
    }
    return provider;
  }

  public static setActiveProvider(name: string): void {
    if (!this.providers.has(name.toLowerCase())) {
      throw new Error(`Cannot set unknown AI Provider "${name}".`);
    }
    this.activeProviderName = name;
  }

  public static getAvailableProviders(): { name: string; isDemo: boolean; version: string }[] {
    return Array.from(this.providers.values()).map((p) => ({
      name: p.name,
      isDemo: p.isDemo,
      version: p.version
    }));
  }
}
