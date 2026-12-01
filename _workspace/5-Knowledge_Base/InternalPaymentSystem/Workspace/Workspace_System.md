# Workspace — System Architecture & Flow (v1.71.0)

`WorkspaceSettingsService.resolveStageCodes()` đọc JSON 3 tầng từ `SystemConfig` (`WORKSPACE_SETTINGS`, cache TTL 30s, fallback về `WorkspaceRegistryService`).
