import { Logger } from '@nestjs/common';

export function logAuditEvent(
  logger: Logger,
  action: string,
  actorId: string,
  details: Record<string, unknown>,
): void {
  logger.log(
    JSON.stringify({
      audit: true,
      action,
      actor_id: actorId,
      ...details,
      timestamp: new Date().toISOString(),
    }),
  );
}
