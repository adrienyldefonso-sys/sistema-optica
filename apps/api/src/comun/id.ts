import { z } from 'zod';

/** Para `@Param('id', { schema: idSchema })`. */
export const idSchema = z.uuid();
