import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { roomRouter } from "~/server/api/routers/room";
import { calendarRouter } from "~/server/api/routers/calendar";
import { tasksRouter } from "~/server/api/routers/tasks";
import { userRouter } from "~/server/api/routers/user";

export const appRouter = createTRPCRouter({
  room: roomRouter,
  calendar: calendarRouter,
  tasks: tasksRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
