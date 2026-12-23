import { z } from "zod";

export const echoRequestSchema = z.object({
  message: z.string().trim().min(1, "message is required")
});
