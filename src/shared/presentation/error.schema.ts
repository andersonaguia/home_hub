import { z } from 'zod';

export const errorResponseSchema = z.object({
  code: z.string().describe('Identificador estável do erro'),
  message: z.string().describe('Descrição legível'),
});
