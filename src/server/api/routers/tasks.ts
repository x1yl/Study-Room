import { TRPCError } from "@trpc/server";
import { google } from "googleapis";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

const tasks = google.tasks("v1");

export const tasksRouter = createTRPCRouter({
  getTasks: protectedProcedure
    .input(
      z
        .object({
          timeMin: z.string().optional(),
          timeMax: z.string().optional(),
        })
        .optional(),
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
          message: "Google Tasks not connected",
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
        const taskLists = await tasks.tasklists.list({ auth });
        const lists = (taskLists.data.items ?? []).filter(
          (list): list is typeof list & { id: string } => Boolean(list.id),
        );

        const allTasksResponses = await Promise.all(
          lists.map((list) =>
            tasks.tasks.list({
              auth,
              tasklist: list.id,
              showCompleted: false,
              showHidden: false,
              // Only constrain by due date when the caller asks for it.
              dueMin: input?.timeMin,
              dueMax: input?.timeMax,
              maxResults: 100,
            }),
          ),
        );

        return allTasksResponses.flatMap((response, index) => {
          const listInfo = lists[index];
          return (response.data.items ?? []).map((task) => ({
            ...task,
            listId: listInfo?.id ?? "",
            listTitle: listInfo?.title ?? "Tasks",
            type: "task" as const,
          }));
        });
      } catch (error) {
        console.error("Google Tasks error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not load Google Tasks. Reconnect Google to refresh access.",
        });
      }
    }),
});
