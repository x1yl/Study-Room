import { TRPCError } from "@trpc/server";
import { google } from "googleapis";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

const calendar = google.calendar("v3");

export const calendarRouter = createTRPCRouter({
  getCalendarData: protectedProcedure
    .input(
      z.object({
        timeMin: z.string().optional(),
        timeMax: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const account = await ctx.db.account.findFirst({
        where: {
          userId: ctx.session.user.id,
          provider: "google",
        },
      });

      if (!account?.access_token) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Google Calendar not connected",
        });
      }

      const auth = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
      );

      auth.setCredentials({
        access_token: account.access_token,
        refresh_token: account.refresh_token,
      });

      try {
        const calendarList = await calendar.calendarList.list({ auth });
        const calendars = (calendarList.data.items ?? []).filter(
          (item): item is typeof item & { id: string } => Boolean(item.id),
        );

        const timeMin = input.timeMin ?? new Date().toISOString();
        const timeMax =
          input.timeMax ??
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

        const allEventsResponses = await Promise.all(
          calendars.map((cal) =>
            calendar.events.list({
              auth,
              calendarId: cal.id,
              timeMin,
              timeMax,
              singleEvents: true,
              orderBy: "startTime",
              maxResults: 100,
            }),
          ),
        );

        const allEvents = allEventsResponses.flatMap((response, index) => {
          const calendarInfo = calendars[index];
          return (response.data.items ?? []).map((event) => ({
            ...event,
            calendarId: calendarInfo?.id ?? "primary",
            calendarTitle: calendarInfo?.summary ?? "Calendar",
            backgroundColor: calendarInfo?.backgroundColor ?? "#4285F4",
          }));
        });

        allEvents.sort((a, b) => {
          const aTime = a.start?.dateTime ?? a.start?.date ?? "";
          const bTime = b.start?.dateTime ?? b.start?.date ?? "";
          return aTime.localeCompare(bTime);
        });

        return { allEvents, calendars };
      } catch (error) {
        console.error("Google Calendar error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            "Could not load Google Calendar. Reconnect Google to refresh access.",
        });
      }
    }),
});
