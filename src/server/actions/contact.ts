"use server";

import { siteConfig } from "@/config/site-config";
import { getClientIp } from "@/lib/client-ip";
import { logger } from "@/lib/logger";
import { GENERIC_FAILURE, sendViaMailService } from "@/lib/mail-service";
import { contactFormSchema, HONEYPOT_FIELD } from "@/types/contact";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Contact form submission (LAC-9922).
 *
 * All of the sending, the honeypot, the content rules, the per-visitor rate limit and the test
 * sentinel now live in the shared mail service. This action's whole job is to collect the three
 * things only a site server can know — the visitor's IP, the dwell time the browser measured, and
 * the hidden field's value — forward them, and show the visitor whatever comes back.
 *
 * It does not interpret the verdict. A honeypot trip comes back as a plain success because the
 * service lies to bots on purpose; a content rejection comes back with a sentence the visitor can
 * act on. Both arrive here as an ordinary result, which is the point: there is one copy of those
 * rules in the company now, not fourteen.
 */
export async function submitContactForm(formData: FormData) {
  try {
    const ip = await getClientIp();

    // Read off FormData, never through the schema. `get` answers null for an absent field and
    // the schema's optional string rejects null, so parsing it would turn a submission that
    // simply omitted the hidden input - a direct post, or a stale cached bundle - into a hard
    // validation error instead of a message we send.
    const honeypotValue = formData.get(HONEYPOT_FIELD);

    const data = {
      name: formData.get("name"),
      contactInfo: formData.get("contactInfo"),
      message: formData.get("message"),
    };

    const validatedData = contactFormSchema.parse(data);

    const rawTimeOnPage = Number(formData.get("timeOnPageMs"));
    const timeOnPageMs = Number.isFinite(rawTimeOnPage) ? rawTimeOnPage : 0;

    // The field is "email or phone number, optional", so a real enquiry can arrive with a phone
    // number or with nothing at all, and those have always been delivered. The service requires a
    // valid address because it reply-to's the visitor. So when we have no address we reply-to the
    // site's own noreply and keep whatever they did give us in the body, where a person reading
    // the mail will see it. Nothing a visitor can send gets dropped by this.
    const contactInfo = validatedData.contactInfo?.trim() ?? "";
    const hasEmail = EMAIL_PATTERN.test(contactInfo);
    const message = hasEmail
      ? validatedData.message
      : [
          validatedData.message,
          "",
          contactInfo ? `Contact info given: ${contactInfo}` : "No contact info given.",
        ].join("\n");

    const result = await sendViaMailService({
      name: validatedData.name,
      email: hasEmail ? contactInfo : siteConfig.email.noreply,
      message,
      honeypot: typeof honeypotValue === "string" ? honeypotValue : "",
      timeOnPageMs,
      ip,
    });

    if (!result.ok) {
      // `result.error` is already visitor-safe: mail-service maps by status and logs the raw
      // service text itself (LAC-10120 F2).
      return { success: false, error: result.error };
    }

    // No newsletter opt-in here any more (LAC-10120 F4). It was the only reason this site held a
    // full-access Resend key, and on a honeypot hit it subscribed whatever address a bot supplied,
    // unlimited, because the service answers bots with a fake success (F1).
    return { success: true };
  } catch (error) {
    // A zod failure here is a JSON dump and anything else is an internal message. Neither is
    // for a visitor; the client-side schema already shows field errors to a real person.
    logger.error("Contact form submission failed", { context: "contact", error });
    return { success: false, error: GENERIC_FAILURE };
  }
}
