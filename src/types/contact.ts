import { z } from "zod";

/** Hidden honeypot input (LAC-6012). Same name townofharmony.org and uibrary.com use. */
export const HONEYPOT_FIELD = "website";

export const contactFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  contactInfo: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
  newsletter: z.boolean(),
  /**
   * Honeypot. Hidden from people, so a value means a bot filled it. On the
   * schema only because the form serialises its values into FormData; the
   * server reads it off FormData before validation. Never render it visibly.
   */
  [HONEYPOT_FIELD]: z.string().optional(),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;
