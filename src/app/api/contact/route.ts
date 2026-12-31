import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { rateLimiter } from "~/app/api/contact/middleware";

interface ContactFormData {
  email: string;
  name: string;
  message: string;
  subject: string;
  token: string;
}

interface TurnstileResponse {
  success: boolean;
  error?: string[];
  "error-codes"?: string[];
}

function isContactFormData(data: unknown): data is ContactFormData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.email === "string" &&
    typeof d.name === "string" &&
    typeof d.message === "string" &&
    typeof d.subject === "string" &&
    typeof d.token === "string"
  );
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

export async function POST(request: Request) {
  try {
    const limitResult = await rateLimiter(request);
    if (limitResult) return limitResult;

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(await request.text());
    } catch {
      return NextResponse.json({ error: "Invalid request format" }, { status: 400 });
    }

    if (!isContactFormData(rawBody)) {
      return NextResponse.json(
        { error: "Invalid request format" },
        { status: 400 },
      );
    }

    const { email, name, message, subject, token } = rawBody;

    if (!process.env.CLOUDFLARE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Contact form security check is not configured" },
        { status: 500 },
      );
    }

    const formData = new URLSearchParams();
    formData.append("secret", process.env.CLOUDFLARE_SECRET_KEY);
    formData.append("response", token);

    const turnstileRes = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: formData,
      },
    );

    if (!turnstileRes.ok) {
      throw new Error("Failed to verify security token");
    }

    const turnstileData = (await turnstileRes.json()) as TurnstileResponse;
    if (!turnstileData.success) {
      return NextResponse.json(
        { error: "Invalid security token" },
        { status: 400 },
      );
    }

    if (!email || !name || !message || !subject) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 },
      );
    }

    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASSWORD ||
      !process.env.TO_EMAIL ||
      !process.env.FROM_EMAIL
    ) {
      return NextResponse.json(
        { error: "Email delivery is not configured" },
        { status: 500 },
      );
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT ?? "587", 10),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    await transporter.verify();

    await transporter.sendMail({
      from: process.env.FROM_EMAIL,
      replyTo: `"${name.replace(/"/g, "")}" <${email}>`,
      to: process.env.TO_EMAIL,
      subject: subject || `New Contact Form Message from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              .container { font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; }
              .header { background: #111; color: #fff; padding: 20px; }
              .content { padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; }
              .field { margin-bottom: 16px; }
              .label { font-weight: bold; }
              .message { white-space: pre-wrap; background: white; padding: 15px; border: 1px solid #e2e8f0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0;">${escapeHtml(subject)}</h2>
              </div>
              <div class="content">
                <div class="field">
                  <span class="label">From:</span>
                  <p style="margin: 5px 0;">${escapeHtml(name)}</p>
                </div>
                <div class="field">
                  <span class="label">Email:</span>
                  <p style="margin: 5px 0;">${escapeHtml(email)}</p>
                </div>
                <div class="field">
                  <span class="label">Message:</span>
                  <div class="message">${escapeHtml(message)}</div>
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Email error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to send message",
      },
      { status: 500 },
    );
  }
}
