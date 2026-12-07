"use server";

import { siteConfig } from "@/config/site-config";
import { getClientIp } from "@/lib/client-ip";
import { logger } from "@/lib/logger";
import { sendViaMailService } from "@/lib/mail-service";
import { addContactToAudience } from "@/server/actions/subscribe";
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

    const data = {
      name: formData.get("name"),
      contactInfo: formData.get("contactInfo"),
      message: formData.get("message"),
      newsletter: formData.get("newsletter") === "true",
      [HONEYPOT_FIELD]: formData.get(HONEYPOT_FIELD),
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
      honeypot: typeof data[HONEYPOT_FIELD] === "string" ? data[HONEYPOT_FIELD] : "",
      timeOnPageMs,
      ip,
    });

    if (!result.ok) {
      logger.warn("Contact form not sent", { context: "contact", ip, error: result.error });
      return { success: false, error: result.error };
    }

    // Audience membership is not mail, so it stays here. It is the one reason this site still
    // needs its own Resend key (see LAC-9265).
    if (validatedData.newsletter && hasEmail) {
      try {
        await addContactToAudience(contactInfo);
      } catch (error) {
        logger.error("Contact form newsletter opt-in failed", { context: "contact", error });
        // A failed opt-in must not fail a delivered message.
      }
    }

    return { success: true };
  } catch (error) {
    logger.error("Contact form submission failed", { context: "contact", error });
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send message",
    };
  }
}
