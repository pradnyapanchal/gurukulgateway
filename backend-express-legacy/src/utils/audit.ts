import type { Request } from 'express'
import { AuditLog } from '../models/AuditLog'

export const audit = (req: Request, action: string, targetType: string, targetId: unknown, meta?: Record<string, unknown>) =>
  AuditLog.create({ actorId: req.user?._id, action, targetType, targetId: String(targetId), meta, ip: req.ip })
