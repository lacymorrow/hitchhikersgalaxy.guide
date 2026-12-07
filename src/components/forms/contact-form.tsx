"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { submitContactForm } from "@/server/actions/contact";
import { type ContactFormData, contactFormSchema, HONEYPOT_FIELD } from "@/types/contact";

interface ContactFormProps {
  /** Optional default values for the form */
  defaultValues?: Partial<ContactFormData>;
  /** Optional callback when form is submitted successfully */
  onSuccess?: (data: ContactFormData) => void;
  /** Custom class name for the form container */
  className?: string;
}

export function ContactForm({ defaultValues, onSuccess, className }: ContactFormProps) {
  /**
   * When this form first rendered. The mail service needs a dwell time and only the browser can
   * measure one (LAC-9922); a missing value is a 400, not a silent pass. A ref, not state, so
   * reading it never re-renders and typing never resets it.
   */
  const mountedAt = useRef(Date.now());

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      contactInfo: "",
      message: "",
      newsletter: false,
      [HONEYPOT_FIELD]: "",
      ...defaultValues,
    },
  });

  async function onSubmit(data: ContactFormData) {
    try {
      const formData = new FormData();
      for (const [key, value] of Object.entries(data)) {
        formData.append(key, value?.toString() ?? "");
      }
      formData.append("timeOnPageMs", String(Date.now() - mountedAt.current));

      const result = await submitContactForm(formData);

      if (result.success) {
        toast.success("Message sent!", {
          description: "We'll get back to you as soon as possible.",
        });
        form.reset();
        onSuccess?.(data);
      } else {
        toast.error("Error", {
          description: result.error ?? "Something went wrong. Please try again.",
        });
      }
    } catch (_error) {
      toast.error("Error", {
        description: "Something went wrong. Please try again.",
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={className}>
        {/*
          LAC-6012 honeypot. Off-screen, out of the tab order and out of the
          accessibility tree. The data-* attributes tell password managers to
          leave it alone: an autofilled decoy would bin a real lead.
        */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
          <input
            {...form.register(HONEYPOT_FIELD)}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            data-1p-ignore
            data-bwignore
            data-lpignore="true"
            data-form-type="other"
          />
        </div>
        <div
          className={cn(
            "grid gap-6",
            form.formState.isSubmitting && "pointer-events-none opacity-60"
          )}
        >
          {/* Name Field */}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Your name"
                    {...field}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Contact Info Field */}
          <FormField
            control={form.control}
            name="contactInfo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Contact Info{" "}
                  <span className="text-xs text-muted-foreground">
                    (email or phone number, optional)
                  </span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="your@email.com or phone number"
                    {...field}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Message Field */}
          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Tell us how we can help..."
                    className="min-h-[150px]"
                    {...field}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Newsletter Opt-in */}
          <FormField
            control={form.control}
            name="newsletter"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start gap-x-3 gap-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={form.formState.isSubmitting}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Stay Updated</FormLabel>
                  <FormDescription>
                    Receive occasional updates about new features and announcements.
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="mt-8 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            "Send Message"
          )}
        </Button>
      </form>
    </Form>
  );
}
