export const PUBLIC_CONFIG_KEYS = [
  'TIMEZONE_OFFSET',
  'DEFAULT_LANGUAGE',
] as const;

export type PublicConfigKey = (typeof PUBLIC_CONFIG_KEYS)[number];
