"use client";

import { useState } from "react";
import { CheckIcon, PlusIcon, TrashIcon } from "~/components/Icons";
import { formatDueDate, formatEventDateKey, toDateKey } from "~/lib/format";
import { taskProgress } from "~/lib/stats";
import type { Profile, Room, Task } from "~/lib/types";
import { api } from "~/trpc/react";

function newTaskId(): string {
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.createdAt - b.createdAt;
  });
}

export function TaskManifest({
  room,
  profile,
  now,
}: {
  room: Room;
  profile: Profile;
  now: number | null;
}) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const utils = api.useUtils();

  const updateState = api.room.updateState.useMutation({
    onSuccess: () => {
      setError("");
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const todayKey = now ? toDateKey(new Date(now)) : "";
  const tasks = sortTasks(room.tasks);
  const progress = taskProgress(room);
  const completed = room.tasks.filter((task) => task.done).length;

  function updateTasks(next: Task[], onSuccess?: () => void) {
    updateState.mutate({ roomId: room.id, tasks: next }, { onSuccess });
  }

  function submitTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    const task: Task = {
      id: newTaskId(),
      title: cleaned.slice(0, 140),
      done: false,
      createdAt: Date.now(),
      completedAt: null,
      dueDate: dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : null,
      createdBy: profile.id,
      createdByName: profile.name,
    };
    updateTasks([...room.tasks, task], () => {
      setTitle("");
      setDueDate("");
    });
  }

  function handleToggle(taskId: string) {
    updateTasks(
      room.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const done = !task.done;
        return { ...task, done, completedAt: done ? Date.now() : null };
      }),
    );
  }

  function handleDelete(taskId: string) {
    updateTasks(room.tasks.filter((task) => task.id !== taskId));
  }

  function handleClearCompleted() {
    updateTasks(room.tasks.filter((task) => !task.done));
  }

  return (
    <section className="panel task-panel" aria-labelledby="tasks-heading">
      <div className="panel-head">
        <div>
          <h2 id="tasks-heading" className="panel-title display-md">
            What counts today.
          </h2>
        </div>
        <span className="micro">
          {progress.done} / {progress.total} complete
        </span>
      </div>

      <div
        className="task-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label={`${progress.done} of ${progress.total} tasks complete`}
      >
        <span style={{ width: `${progress.percent}%` }} />
      </div>

      <form className="task-form" onSubmit={submitTask}>
        <label className="sr-only" htmlFor="task-title">
          Task title
        </label>
        <input
          id="task-title"
          className="task-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a task to the manifest…"
          maxLength={140}
          autoComplete="off"
        />
        <label className="sr-only" htmlFor="task-due">
          Due date (optional)
        </label>
        <input
          id="task-due"
          className="task-date"
          type="date"
          value={dueDate}
          min={todayKey || undefined}
          onChange={(event) => setDueDate(event.target.value)}
        />
        <button
          className="btn-solid btn-sm task-add"
          type="submit"
          disabled={!title.trim() || updateState.isPending}
        >
          <PlusIcon /> Add
        </button>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {tasks.length === 0 ? (
        <div className="task-empty">
          <span className="micro">Manifest empty</span>
          <p>Add the first thing that would make this session count.</p>
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => {
            const overdue =
              !task.done && Boolean(todayKey) && Boolean(task.dueDate) && task.dueDate! < todayKey;
            const dueLabel = task.dueDate
              ? todayKey
                ? formatDueDate(task.dueDate, todayKey)
                : formatEventDateKey(task.dueDate)
              : null;

            return (
              <li className={`task-item ${task.done ? "done" : ""}`} key={task.id}>
                <button
                  className="task-check"
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={task.done ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
                  disabled={updateState.isPending}
                  onClick={() => handleToggle(task.id)}
                >
                  {task.done && <CheckIcon size={13} />}
                </button>
                <div className="task-body">
                  <span className="task-title">{task.title}</span>
                  <span className="task-meta micro">
                    {dueLabel && (
                      <span className={`task-due ${overdue ? "overdue" : ""}`}>
                        {overdue ? "Overdue · " : ""}
                        {dueLabel}
                      </span>
                    )}
                    <span>Added by {task.createdByName}</span>
                  </span>
                </div>
                <button
                  className="icon-btn task-delete"
                  type="button"
                  aria-label={`Delete “${task.title}”`}
                  title="Delete task"
                  disabled={updateState.isPending}
                  onClick={() => handleDelete(task.id)}
                >
                  <TrashIcon />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="task-foot">
        <span className="micro">Shared with everyone in this room</span>
        {completed > 0 && (
          <button
            className="text-link"
            type="button"
            disabled={updateState.isPending}
            onClick={handleClearCompleted}
          >
            Clear completed ({completed})
          </button>
        )}
      </div>
    </section>
  );
}
