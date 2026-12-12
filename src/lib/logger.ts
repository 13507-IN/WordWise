type LogLevel = "info" | "warn" | "error";

type LogMeta = Record<string, string | number | boolean | null | undefined>;

function emit(level: LogLevel, event: string, meta?: LogMeta) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta ?? {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function logInfo(event: string, meta?: LogMeta) {
  emit("info", event, meta);
}

export function logWarn(event: string, meta?: LogMeta) {
  emit("warn", event, meta);
}

export function logError(event: string, error?: unknown, meta?: LogMeta) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : undefined;
  emit("error", event, {
    ...meta,
    ...(message ? { error: message } : {}),
  });
}
