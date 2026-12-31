import type { Metadata } from "next";
import { ContactForm } from "~/components/ContactForm";
import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, bug reports, or feedback about Study Room.",
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="contact-page" id="top">
        <div className="contact-shell">
          <div className="contact-intro">
            <h1 className="display-xxl">Open a channel.</h1>
            <p className="lead">
              Questions, bug reports, or feedback about Study Room? Send a message and
              we’ll get back to you.
            </p>
          </div>
          <ContactForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
