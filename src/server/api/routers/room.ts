import { randomInt } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";

import { normalizeRoomCode, ROOM_CODE_ALPHABET } from "~/lib/room-code";
import { presentRoom } from "~/server/presenters";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import {
  clampDurations,
  durationsInputSchema,
  emptyRoomState,
  eventsInputSchema,
  notesInputSchema,
  parseRoomState,
  tasksInputSchema,
} from "~/server/room-state";
import { DEFAULT_DURATIONS, type TimerMode, type TimerState } from "~/lib/types";

const roomIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .transform((value) => normalizeRoomCode(value));

const memberInclude = {
  members: true,
  createdBy: true,
} satisfies Prisma.RoomInclude;

const fullInclude = {
  members: true,
  createdBy: true,
  messages: {
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  },
} satisfies Prisma.RoomInclude;

async function generateRoomCode(db: PrismaClient): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let code = "";
    for (let index = 0; index < 6; index += 1) {
      code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)];
    }
    const existing = await db.room.findUnique({
      where: { id: code },
      select: { id: true },
    });
    if (!existing) return code;
  }
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Could not allocate a room code. Try again.",
  });
}

async function requireMembership(
  db: PrismaClient,
  roomId: string,
  userId: string,
) {
  const room = await db.room.findUnique({
    where: { id: roomId },
    include: { members: { select: { id: true } } },
  });

  if (!room) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
  }

  const isMember =
    room.createdById === userId || room.members.some((m) => m.id === userId);
  if (!isMember) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You are not a member of this room",
    });
  }

  return room;
}

async function presentFullRoom(db: PrismaClient, roomId: string) {
  const room = await db.room.findUnique({
    where: { id: roomId },
    include: fullInclude,
  });
  if (!room) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
  }
  return presentRoom({
    ...room,
    messages: [...room.messages].reverse(),
  });
}

function durationSec(timer: TimerState, mode: TimerMode): number {
  const minutes = timer.durations[mode] ?? DEFAULT_DURATIONS[mode];
  return Math.min(180, Math.max(1, Math.round(minutes))) * 60;
}

export const roomRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(48),
        subject: z.string().trim().max(24).optional(),
        goal: z.string().trim().max(180).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const id = await generateRoomCode(ctx.db);
      const room = await ctx.db.room.create({
        data: {
          id,
          name: input.name,
          subject: input.subject?.toUpperCase() || "GENERAL",
          goal: input.goal ?? "",
          state: emptyRoomState() as unknown as Prisma.InputJsonValue,
          createdBy: { connect: { id: ctx.session.user.id } },
          members: { connect: { id: ctx.session.user.id } },
        },
        include: memberInclude,
      });
      return presentRoom(room);
    }),

  join: protectedProcedure
    .input(z.object({ roomId: roomIdSchema }))
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (!room.members.some((member) => member.id === ctx.session.user.id)) {
        await ctx.db.room.update({
          where: { id: room.id },
          data: { members: { connect: { id: ctx.session.user.id } } },
        });
      }
      return presentFullRoom(ctx.db, room.id);
    }),

  autoJoin: protectedProcedure
    .input(z.object({ roomId: roomIdSchema }))
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (!room.members.some((member) => member.id === ctx.session.user.id)) {
        await ctx.db.room.update({
          where: { id: room.id },
          data: { members: { connect: { id: ctx.session.user.id } } },
        });
      }
      return presentFullRoom(ctx.db, room.id);
    }),

  getRoom: protectedProcedure
    .input(z.object({ roomId: roomIdSchema }))
    .query(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.roomId, ctx.session.user.id);
      return presentFullRoom(ctx.db, input.roomId);
    }),

  getUserRooms: protectedProcedure.query(async ({ ctx }) => {
    const rooms = await ctx.db.room.findMany({
      where: {
        OR: [
          { createdById: ctx.session.user.id },
          { members: { some: { id: ctx.session.user.id } } },
        ],
      },
      include: { members: true, createdBy: true },
      orderBy: { updatedAt: "desc" },
    });
    return rooms.map((room) => presentRoom(room));
  }),

  addMember: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        username: z.string().trim().min(1).max(64),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (room.createdById !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the room host can add members",
        });
      }

      const userToAdd = await ctx.db.user.findFirst({
        where: { name: input.username },
      });
      if (!userToAdd) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `No signed-in member named “${input.username}”`,
        });
      }

      if (!room.members.some((member) => member.id === userToAdd.id)) {
        await ctx.db.room.update({
          where: { id: room.id },
          data: { members: { connect: { id: userToAdd.id } } },
        });
      }

      return presentFullRoom(ctx.db, room.id);
    }),

  removeMember: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        userId: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }

      const userId =
        input.userId === "self" ? ctx.session.user.id : input.userId;

      if (
        userId !== ctx.session.user.id &&
        room.createdById !== ctx.session.user.id
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the room host can remove other members",
        });
      }
      if (userId === room.createdById) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "The room host cannot be removed",
        });
      }

      if (room.members.some((member) => member.id === userId)) {
        await ctx.db.room.update({
          where: { id: room.id },
          data: { members: { disconnect: { id: userId } } },
        });
      }

      return { ok: true };
    }),

  deleteRoom: protectedProcedure
    .input(z.object({ roomId: roomIdSchema }))
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (room.createdById !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the room host can delete this room",
        });
      }
      await ctx.db.room.delete({ where: { id: room.id } });
      return { ok: true };
    }),

  sendMessage: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        content: z.string().trim().min(1).max(500),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.roomId, ctx.session.user.id);
      const message = await ctx.db.$transaction(async (tx) => {
        const created = await tx.message.create({
          data: {
            content: input.content,
            room: { connect: { id: input.roomId } },
            user: { connect: { id: ctx.session.user.id } },
          },
        });
        await tx.room.update({
          where: { id: input.roomId },
          data: { updatedAt: new Date() },
        });
        return created;
      });
      return {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt.getTime(),
        userId: message.userId,
      };
    }),

  getMessages: protectedProcedure
    .input(z.object({ roomId: roomIdSchema }))
    .query(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.roomId, ctx.session.user.id);
      const messages = await ctx.db.message.findMany({
        where: { roomId: input.roomId },
        include: { user: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return messages.reverse().map((message) => ({
        id: message.id,
        authorId: message.userId,
        authorName: message.user.name ?? "Member",
        text: message.content,
        createdAt: message.createdAt.getTime(),
        kind: "text" as const,
      }));
    }),

  updateState: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        tasks: tasksInputSchema.optional(),
        events: eventsInputSchema.optional(),
        notes: notesInputSchema.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (
        room.createdById !== ctx.session.user.id &&
        !room.members.some((member) => member.id === ctx.session.user.id)
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this room",
        });
      }

      const state = parseRoomState(room.state);
      const nextState = {
        ...state,
        ...(input.tasks !== undefined ? { tasks: input.tasks } : {}),
        ...(input.events !== undefined ? { events: input.events } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      };

      await ctx.db.room.update({
        where: { id: room.id },
        data: { state: nextState as unknown as Prisma.InputJsonValue },
      });
      return { ok: true };
    }),

  updateTimer: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        action: z.enum(["start", "pause", "reset", "mode", "skip", "durations"]),
        mode: z.enum(["focus", "short", "long"]).optional(),
        durations: durationsInputSchema.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (
        room.createdById !== ctx.session.user.id &&
        !room.members.some((member) => member.id === ctx.session.user.id)
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this room",
        });
      }

      const state = parseRoomState(room.state);
      const timer = state.timer;
      const now = Date.now();
      let nextTimer: TimerState = timer;

      switch (input.action) {
        case "start": {
          if (!timer.running) {
            const remaining =
              timer.remainingSec > 0 ? timer.remainingSec : timer.totalSec;
            nextTimer = {
              ...timer,
              running: true,
              endsAt: now + remaining * 1000,
              remainingSec: remaining,
              totalSec: Math.max(timer.totalSec, remaining),
              updatedAt: now,
              updatedBy: ctx.session.user.id,
              updatedByName: ctx.session.user.name ?? "Member",
            };
          }
          break;
        }
        case "pause": {
          if (timer.running) {
            const remaining = timer.endsAt
              ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
              : timer.remainingSec;
            nextTimer = {
              ...timer,
              running: false,
              endsAt: null,
              remainingSec: remaining,
              updatedAt: now,
            };
          }
          break;
        }
        case "reset": {
          const total = durationSec(timer, timer.mode);
          nextTimer = {
            ...timer,
            running: false,
            endsAt: null,
            remainingSec: total,
            totalSec: total,
            updatedAt: now,
          };
          break;
        }
        case "mode": {
          if (!input.mode) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Mode is required" });
          }
          if (timer.mode !== input.mode || timer.running) {
            const total = durationSec(timer, input.mode);
            nextTimer = {
              ...timer,
              mode: input.mode,
              running: false,
              endsAt: null,
              remainingSec: total,
              totalSec: total,
              updatedAt: now,
            };
          }
          break;
        }
        case "skip": {
          const nextMode: TimerMode =
            timer.mode === "focus"
              ? (timer.cycle + 1) % 4 === 0
                ? "long"
                : "short"
              : "focus";
          const total = durationSec(timer, nextMode);
          nextTimer = {
            ...timer,
            mode: nextMode,
            running: false,
            endsAt: null,
            remainingSec: total,
            totalSec: total,
            updatedAt: now,
          };
          break;
        }
        case "durations": {
          if (!input.durations) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Durations are required",
            });
          }
          const durations = clampDurations(input.durations);
          const total = durations[timer.mode] * 60;
          nextTimer = {
            ...timer,
            running: false,
            endsAt: null,
            remainingSec: total,
            totalSec: total,
            cycle: 0,
            durations,
            updatedAt: now,
          };
          break;
        }
      }

      const nextState = { ...state, timer: nextTimer };
      await ctx.db.room.update({
        where: { id: room.id },
        data: { state: nextState as unknown as Prisma.InputJsonValue },
      });
      return { ok: true, timer: nextTimer };
    }),

  completeTimer: protectedProcedure
    .input(
      z.object({
        roomId: roomIdSchema,
        expectedEndsAt: z.number(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const room = await ctx.db.room.findUnique({
        where: { id: input.roomId },
        include: { members: { select: { id: true } } },
      });
      if (!room) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Room not found" });
      }
      if (
        room.createdById !== ctx.session.user.id &&
        !room.members.some((member) => member.id === ctx.session.user.id)
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this room",
        });
      }

      const state = parseRoomState(room.state);
      const timer = state.timer;
      if (!timer.running || timer.endsAt !== input.expectedEndsAt) {
        return { completed: false };
      }

      const finishedFocus = timer.mode === "focus";
      const nextCycle = finishedFocus ? timer.cycle + 1 : timer.cycle;
      const nextMode: TimerMode = finishedFocus
        ? nextCycle % 4 === 0
          ? "long"
          : "short"
        : "focus";
      const nextTotal = durationSec(timer, nextMode);
      const now = Date.now();
      const minutes = Math.max(1, Math.round(timer.totalSec / 60));
      const actorId = timer.updatedBy ?? ctx.session.user.id;
      const actorName = timer.updatedByName ?? ctx.session.user.name ?? "Member";

      const focusLog = finishedFocus
        ? [
            ...state.focusLog,
            {
              id: `focus_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
              startedAt: input.expectedEndsAt - timer.totalSec * 1000,
              endedAt: input.expectedEndsAt,
              minutes,
              memberId: actorId,
              memberName: actorName,
            },
          ].slice(-400)
        : state.focusLog;

      const nextTimer: TimerState = {
        ...timer,
        mode: nextMode,
        running: false,
        endsAt: null,
        remainingSec: nextTotal,
        totalSec: nextTotal,
        cycle: nextCycle,
        updatedAt: now,
        updatedBy: null,
        updatedByName: null,
      };

      await ctx.db.room.update({
        where: { id: room.id },
        data: {
          state: { ...state, timer: nextTimer, focusLog } as unknown as Prisma.InputJsonValue,
        },
      });
      return { completed: true };
    }),
});
