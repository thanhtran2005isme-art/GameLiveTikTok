export type LogLevel = 'info' | 'warn' | 'error';

export function writeLog(level: LogLevel, event: string, fields: Record<string, string | number | boolean | null> = {}): void {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...fields,
  });

  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}
