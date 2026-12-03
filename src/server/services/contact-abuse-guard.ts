/**
 * Contact-form abuse mitigation (LAC-5730, part of initiative LAC-3570).
 *
 * A bot submission reached feedback@shipkit.io on 2026-10-27 through this
 * form: name "Nquz Zusbir", a gmail address, body `5115115958` and nothing
 * else. The LAC-3570 monitoring standard only ever asked "can we send mail",
 * never "can this form be abused", so the form relayed it with a green health
 * check all day.
 *
 * Mitigation is invisible on purpose (Lacy, LAC-5730): a honeypot field, a
 * per-IP rate limit (see ./contact-rate-limit) and the two content rules
 * below. No captcha, no challenge page. A challenge on a lead form costs real
 * leads to stop fake ones.
 *
 * The rule we hold to about lying to the submitter: only the honeypot returns
 * a fake success, because no human can realistically trip it. Every content
 * rule explains itself, because a human *can* trip one and has to be able to
 * fix it in five seconds.
 *
 * This module is deliberately pure and free of next/* imports so the health
 * endpoint can exercise it in prod without sending an email, which is how the
 * monitoring cron asserts the mitigation is still live.
 */

import { HONEYPOT_FIELD } from "@/types/contact";

export { HONEYPOT_FIELD };

export type AbuseRejectReason = "no_letters" | "link_spam";

export type AbuseVerdict =
  /** Looks like a person. Send it. */
  | { action: "allow" }
  /** Honeypot. Discard the message and report success to the caller. */
  | { action: "drop"; reason: "honeypot" }
  /** Tell the submitter what to change. Nothing is sent. */
  | { action: "reject"; reason: AbuseRejectReason; message: string };

/**
 * An absolute URL, or a www-prefixed host. A bare "example.com" deliberately
 * does not count: people type bare domains, link farms paste real URLs.
 */
const URL_PATTERN = /(?:https?:\/\/|\bwww\.[a-z0-9-]+\.[a-z]{2,})/gi;

/** Markup a browser form cannot produce. Its presence means a scripted post. */
const BBCODE_LINK_PATTERN = /\[\/?(?:url|link)\b[^\]]*\]/i;

/** More than a couple of links in one message is a link farm, not an enquiry. */
const MAX_LINKS_IN_MESSAGE = 3;

const countUrls = (value: string): number => (value.match(URL_PATTERN) ?? []).length;

const hasLetter = (value: string): boolean => /\p{L}/u.test(value);

/**
 * True when a bot filled the hidden field. Whitespace does not count, so an
 * overzealous password manager that writes a space cannot silently bin a real
 * lead.
 */
export const isHoneypotTripped = (formData: FormData): boolean => {
  const value = formData.get(HONEYPOT_FIELD);
  return typeof value === "string" && value.trim().length > 0;
};

export interface ContactSubmissionContent {
  name: string;
  contactInfo?: string | null;
  message: string;
}

/**
 * The two content rules. Both are chosen for a near-zero false-positive rate
 * rather than for coverage: a missed spam costs us one deleted email, a false
 * positive costs us a client lead.
 *
 * Note what is NOT here. An earlier draft scored a "gibberish name" signal on
 * vowel ratio. It rejects Ng, Nguyen and Krzysztof — real names, mostly
 * non-English ones — so it was cut rather than tuned. A scoring threshold over
 * four weak signals went the same way: a knob nobody would ever tune.
 */
export const assessSubmissionContent = ({
  name,
  message,
}: ContactSubmissionContent): AbuseVerdict => {
  // `\p{L}` covers every script, so a message in Chinese or Arabic passes and
  // only a body of digits and punctuation — the LAC-5633 payload — fails.
  if (!hasLetter(message)) {
    return {
      action: "reject",
      reason: "no_letters",
      message: "Could you add a little more detail about what you need?",
    };
  }

  if (
    countUrls(name) > 0 ||
    countUrls(message) >= MAX_LINKS_IN_MESSAGE ||
    BBCODE_LINK_PATTERN.test(message)
  ) {
    return {
      action: "reject",
      reason: "link_spam",
      message: "This form can't take that many links. Tell us in words and we'll follow up.",
    };
  }

  return { action: "allow" };
};
