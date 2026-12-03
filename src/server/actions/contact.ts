"use server";

import { siteConfig } from "@/config/site-config";
import { logger } from "@/lib/logger";
import { resend } from "@/lib/resend";
import { addContactToAudience } from "@/server/actions/subscribe";
import { assessSubmissionContent, isHoneypotTripped } from "@/server/services/contact-abuse-guard";
import { checkContactFormRateLimit, getClientIp } from "@/server/services/contact-rate-limit";
import { contactFormSchema } from "@/types/contact";

export async function submitContactForm(formData: FormData) {
  try {
    const ip = await getClientIp();

    // LAC-6012 layer 1. No human fills a field they cannot see, so this is
    // the one check that lies: report success and bin the message, or bots
    // learn to leave the field alone. No provider id comes back.
    if (isHoneypotTripped(formData)) {
      logger.warn("Contact form blocked", { context: "contact", ip, reason: "honeypot" });
      return { success: true };
    }

    // Get form data
    const data = {
      name: formData.get("name"),
      contactInfo: formData.get("contactInfo"),
      message: formData.get("message"),
      newsletter: formData.get("newsletter") === "true",
    };

    // Validate form data
    const validatedData = contactFormSchema.parse(data);

    // Layer 2. Before the rate limit so a person who fixes their message
    // does not burn an hourly slot. Every content rule explains itself.
    const verdict = assessSubmissionContent(validatedData);
    if (verdict.action === "reject") {
      logger.warn("Contact form blocked", { context: "contact", ip, reason: verdict.reason });
      return { success: false, error: verdict.message };
    }

    // Layer 3.
    const rateLimit = await checkContactFormRateLimit(ip);
    if (!rateLimit.allowed) {
      logger.warn("Contact form blocked", { context: "contact", ip, reason: "rate_limited" });
      return { success: false, error: rateLimit.error };
    }

    if (!resend) {
      console.warn("Resend client not initialized - RESEND_API_KEY not set");
      return { success: false, error: "Email service not configured" };
    }

    // Send email
    const result = await resend.emails.send({
      from: `Contact Form <${siteConfig.email.noreply}>`,
      to: [siteConfig.email.support],
      subject: `New Contact Form Submission — ${siteConfig.name}`,
      replyTo: validatedData.contactInfo,
      html: `
                <h2>New Contact Form Submission</h2>
                <p><strong>From:</strong> ${validatedData.name}</p>
                ${validatedData.contactInfo ? `<p><strong>Contact:</strong> ${validatedData.contactInfo}</p>` : ""}
                <p><strong>Message:</strong></p>
                <p>${validatedData.message.replace(/\n/g, "<br>")}</p>
                <p><strong>Newsletter:</strong> ${validatedData.newsletter ? "Yes" : "No"}</p>
            `,
    });

    // Handle newsletter subscription if requested
    if (validatedData.newsletter && validatedData.contactInfo?.includes("@")) {
      try {
        await addContactToAudience(validatedData.contactInfo);
      } catch (error) {
        console.error("Error subscribing to newsletter:", error);
        // Don't fail the whole request if newsletter subscription fails
      }
    }

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send message",
    };
  }
}
