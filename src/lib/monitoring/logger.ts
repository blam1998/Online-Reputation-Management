type MonitoringLevel = "info" | "warn" | "error";

export type MonitoringMetadata = Record<string, unknown>;

interface MonitoringEventPayload {
  event: string;
  timestamp: string;
  metadata?: MonitoringMetadata;
}

function getConsoleMethod(level: MonitoringLevel) {
  if (level === "error") {
    return console.error;
  }
  if (level === "warn") {
    return console.warn;
  }
  return console.info;
}

function emit(level: MonitoringLevel, event: string, metadata?: MonitoringMetadata) {
  const payload: MonitoringEventPayload = {
    event,
    timestamp: new Date().toISOString(),
    ...(metadata ? { metadata } : {}),
  };

  const method = getConsoleMethod(level);
  method(`[monitor:${level}] ${event}`, payload);
}

export const appLogger = {
  info(event: string, metadata?: MonitoringMetadata) {
    emit("info", event, metadata);
  },
  warn(event: string, metadata?: MonitoringMetadata) {
    emit("warn", event, metadata);
  },
  error(event: string, metadata?: MonitoringMetadata) {
    emit("error", event, metadata);
  },
};
