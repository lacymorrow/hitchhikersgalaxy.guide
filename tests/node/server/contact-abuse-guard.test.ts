import { describe, expect, it } from "vitest";
import {
  assessSubmissionContent,
  HONEYPOT_FIELD,
  isHoneypotTripped,
} from "@/server/services/contact-abuse-guard";

/**
 * LAC-5730. A bot submission reached feedback@shipkit.io on 2026-10-27 through
 * a downstream contact form: name "Nquz Zusbir", a gmail address, and the body
 * `5115115958` with nothing else. These tests pin the mitigation that rejects it
 * and, more importantly, pin the real submissions that must keep getting through.
 */

const legit = {
  name: "Dana Whitfield",
  contactInfo: "dana@example.com",
  message: "Do you have a pricing tier for a 4-person team? We need the data table blocks.",
};

const makeFormData = (fields: Record<string, string>) => {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
};

describe("isHoneypotTripped", () => {
  it("is not tripped by a submission that leaves the hidden field alone", () => {
    expect(isHoneypotTripped(makeFormData({ name: legit.name, [HONEYPOT_FIELD]: "" }))).toBe(false);
  });

  it("is not tripped when the hidden field is absent entirely", () => {
    expect(isHoneypotTripped(makeFormData({ name: legit.name }))).toBe(false);
  });

  it("is not tripped by whitespace, which an overzealous autofill can leave behind", () => {
    expect(isHoneypotTripped(makeFormData({ [HONEYPOT_FIELD]: "   " }))).toBe(false);
  });

  it("is tripped when a bot fills the hidden field", () => {
    expect(isHoneypotTripped(makeFormData({ [HONEYPOT_FIELD]: "https://cheap-seo.example" }))).toBe(
      true
    );
  });
});

describe("assessSubmissionContent — the LAC-5633 payload", () => {
  it("rejects the exact bot submission that got through", () => {
    const verdict = assessSubmissionContent({
      name: "Nquz Zusbir",
      contactInfo: "nquzzusbir@gmail.com",
      message: "5115115958",
    });

    expect(verdict.action).toBe("reject");
    expect(verdict.action === "reject" && verdict.reason).toBe("no_letters");
    // The human who trips this must be told how to fix it, never silently dropped.
    expect(verdict.action === "reject" && verdict.message.length).toBeGreaterThan(0);
  });

  it("rejects a message of digits and punctuation with no words in it", () => {
    const verdict = assessSubmissionContent({ ...legit, message: "+1 (511) 511-5958 ... !!!" });
    expect(verdict.action).toBe("reject");
    expect(verdict.action === "reject" && verdict.reason).toBe("no_letters");
  });
});

describe("assessSubmissionContent — real submissions must get through", () => {
  it("allows an ordinary enquiry", () => {
    expect(assessSubmissionContent(legit).action).toBe("allow");
  });

  it("allows a short one-word message", () => {
    expect(assessSubmissionContent({ ...legit, message: "Pricing?" }).action).toBe("allow");
  });

  it("allows a message that is mostly a phone number but says something", () => {
    expect(
      assessSubmissionContent({ ...legit, message: "Call me on 511-511-5958, mornings are best." })
        .action
    ).toBe("allow");
  });

  it("allows one link, which a real person sends all the time", () => {
    expect(
      assessSubmissionContent({
        ...legit,
        message: "Can you make the pricing block look like https://example.com/pricing ?",
      }).action
    ).toBe("allow");
  });

  it("allows names the removed vowel-ratio heuristic would have flagged", () => {
    // Deliberate regression guard: a gibberish-name detector rejects real names.
    for (const name of ["Ng", "Krzysztof Brzęczyszczykiewicz", "Nguyen Thi", "Mbgwe Nkrumah"]) {
      expect(assessSubmissionContent({ ...legit, name }).action).toBe("allow");
    }
  });

  it("allows a message written without Latin letters", () => {
    expect(assessSubmissionContent({ ...legit, message: "你好，请问有团队定价吗？" }).action).toBe(
      "allow"
    );
  });

  it("allows an empty contactInfo, which the form marks optional", () => {
    expect(assessSubmissionContent({ ...legit, contactInfo: "" }).action).toBe("allow");
  });
});

describe("assessSubmissionContent — link spam", () => {
  it("rejects a link farm in the message", () => {
    const verdict = assessSubmissionContent({
      ...legit,
      message: "Buy links http://a.example http://b.example and https://c.example today",
    });
    expect(verdict.action).toBe("reject");
    expect(verdict.action === "reject" && verdict.reason).toBe("link_spam");
  });

  it("rejects a URL in the name field, which is never a real name", () => {
    const verdict = assessSubmissionContent({ ...legit, name: "https://cheap-seo.example" });
    expect(verdict.action).toBe("reject");
    expect(verdict.action === "reject" && verdict.reason).toBe("link_spam");
  });

  it("rejects BBCode link markup, which a browser form cannot produce", () => {
    const verdict = assessSubmissionContent({
      ...legit,
      message: "great site [url=http://spam.example]click[/url] thanks",
    });
    expect(verdict.action).toBe("reject");
    expect(verdict.action === "reject" && verdict.reason).toBe("link_spam");
  });
});
