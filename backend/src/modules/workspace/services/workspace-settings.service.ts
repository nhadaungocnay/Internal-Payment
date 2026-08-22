import { Injectable, Logger } from '@nestjs/common';
import { SystemConfigService } from '../../../system-config/system-config.service';

/** SystemConfig key holding the workspace status overrides JSON. */
const SETTINGS_KEY = 'WORKSPACE_SETTINGS';

/**
 * Universal Workspace Settings Engine (TASK-218 / DECISION-039 + DECISION-040).
 *
 * Shape stored in SystemConfig.WORKSPACE_SETTINGS:
 *   { WORKSPACE_CODE: { SUBSYSTEM_CODE: { cardKey: ['STATUS_CODE', ...] } } }
 *
 * DECISION-039 fallback rule: a missing config row, corrupt JSON, or an
 * empty/invalid override list ALWAYS falls back to the caller's defaults —
 * absence of configuration can never break a workspace.
 */
@Injectable()
export class WorkspaceSettingsService {
  private readonly logger = new Logger(WorkspaceSettingsService.name);

  /** Process-local cache of WORKSPACE_SETTINGS (PERF-001, TASK-229). */
  private cachedSettings: Record<string, unknown> | null = null;
  private cacheExpiry = 0;
  private readonly CACHE_TTL_MS = 30_000; // 30 seconds

  constructor(private readonly systemConfigService: SystemConfigService) {}

  /** Returns the raw overrides object; {} when nothing (valid) is stored. */
  async getSettings(): Promise<Record<string, unknown>> {
    const now = Date.now();
    if (this.cachedSettings !== null && now < this.cacheExpiry) {
      return this.cachedSettings;
    }
    try {
      const config = await this.systemConfigService.findOne(SETTINGS_KEY);
      if (!config || !config.ConfigValue) {
        this.cachedSettings = {};
        this.cacheExpiry = now + this.CACHE_TTL_MS;
        return {};
      }
      const parsed = JSON.parse(config.ConfigValue);
      const result =
        !parsed || typeof parsed !== 'object' || Array.isArray(parsed)
          ? {}
          : parsed;
      this.cachedSettings = result;
      this.cacheExpiry = now + this.CACHE_TTL_MS;
      return result;
    } catch (error: any) {
      this.logger.warn(
        `WORKSPACE_SETTINGS unreadable, falling back to defaults: ${error.message}`,
      );
      this.cachedSettings = {};
      this.cacheExpiry = now + this.CACHE_TTL_MS;
      return {};
    }
  }

  /** Validates and persists the overrides payload, returns the stored state. */
  async updateSettings(payload: unknown): Promise<Record<string, unknown>> {
    this.assertValidShape(payload);
    await this.systemConfigService.createOrUpdate(
      SETTINGS_KEY,
      JSON.stringify(payload),
      'json',
      'Dynamic workspace card status overrides (TASK-218)',
    );
    // Invalidate immediately so admin saves are never served stale.
    this.cachedSettings = null;
    this.cacheExpiry = 0;
    return this.getSettings();
  }

  /**
   * Resolves one card's status list. `path` walks the nesting levels
   * ([WORKSPACE, SUBSYSTEM, cardKey]); any missing level or empty list
   * yields `defaults` (DECISION-039).
   */
  async resolveStageCodes(
    path: string[],
    defaults: string[],
  ): Promise<string[]> {
    const settings = await this.getSettings();
    let node: unknown = settings;
    for (const key of path) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) {
        return defaults;
      }
      node = (node as Record<string, unknown>)[key];
    }
    if (!Array.isArray(node) || node.length === 0) return defaults;
    const codes = node.map(String).filter((c) => c.trim().length > 0);
    return codes.length > 0 ? codes : defaults;
  }

  /** PUT validation: 3-level object tree, leaves are non-empty string arrays. */
  private assertValidShape(payload: unknown): void {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('SETTINGS_INVALID_ROOT');
    }
    for (const [workspaceCode, subsystems] of Object.entries(payload)) {
      if (
        !subsystems ||
        typeof subsystems !== 'object' ||
        Array.isArray(subsystems)
      ) {
        throw new Error(`SETTINGS_INVALID_WORKSPACE:${workspaceCode}`);
      }
      for (const [subsystemCode, cards] of Object.entries(
        subsystems as Record<string, unknown>,
      )) {
        if (!cards || typeof cards !== 'object' || Array.isArray(cards)) {
          throw new Error(
            `SETTINGS_INVALID_SUBSYSTEM:${workspaceCode}.${subsystemCode}`,
          );
        }
        for (const [cardKey, codes] of Object.entries(
          cards as Record<string, unknown>,
        )) {
          if (
            !Array.isArray(codes) ||
            codes.length === 0 ||
            !codes.every((c) => typeof c === 'string' && c.trim().length > 0)
          ) {
            throw new Error(
              `SETTINGS_INVALID_CARD:${workspaceCode}.${subsystemCode}.${cardKey}`,
            );
          }
        }
      }
    }
  }
}
