"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomView } from "@/server/rooms";
import { loadSession, saveSession, type RoomSession } from "./storage";

const POLL_MS = 900;
/** A request that never answers (phone asleep, network change) must not stop the polling. */
const TIMEOUT_MS = 8_000;
type Entered = { token: string; playerId: string; room: RoomView };
type Received = { room: RoomView; deadline: number | null };

class RequestError extends Error {}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), ...init });
  const data = await response.json();
  if (!response.ok) throw new RequestError(data.error ?? "unavailable");
  return data as T;
}

const reasonOf = (error: unknown) => (error instanceof RequestError ? error.message : "unavailable");

/** Keeps one online room in step with the server, and finds it again after a reload. */
export function useRoom() {
  const [session, setSession] = useState<RoomSession | null>(null);
  const [received, setReceived] = useState<Received | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLost, setLost] = useState(false);
  // Answers can come back out of order: only what was asked after the last action counts.
  const epoch = useRef(0);
  const pending = useRef(false);
  const [isBusy, setBusy] = useState(false);

  const receive = useCallback((room: RoomView) => {
    setError(null);
    setReceived({ room, deadline: room.remainingMs === null ? null : Date.now() + room.remainingMs });
    setLost(false);
  }, []);

  const leave = useCallback((reason: string | null = null) => {
    epoch.current += 1;
    saveSession(null);
    setSession(null);
    setReceived(null);
    setLost(false);
    setError(reason);
  }, []);

  /** Tells the others at once, but never keeps the player waiting for the answer. */
  const quit = useCallback(() => {
    if (session) void request(`/api/rooms/${session.code}`, { method: "POST", headers: { "x-player-token": session.token }, body: JSON.stringify({ type: "leave" }) }).catch(() => undefined);
    leave();
  }, [session, leave]);

  useEffect(() => setSession(loadSession()), []);

  useEffect(() => {
    if (!session) return;
    let timer = 0;
    let isStopped = false;
    const poll = async () => {
      const asked = epoch.current;
      try {
        const room = await request<RoomView>(`/api/rooms/${session.code}`, { headers: { "x-player-token": session.token } });
        if (!isStopped && asked === epoch.current) receive(room);
      } catch (cause) {
        if (isStopped) return;
        const reason = reasonOf(cause);
        if (reason === "missing" || reason === "auth") return leave("missing");
        setLost(true);
      }
      if (!isStopped) timer = window.setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      isStopped = true;
      window.clearTimeout(timer);
    };
  }, [session, receive, leave]);

  /** One request at a time: a double click must not take two seats or play twice. */
  const once = useCallback(async (work: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await work();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, []);

  const enter = useCallback((body: object) => once(async () => {
    try {
      const entered = await request<Entered>("/api/rooms", { method: "POST", body: JSON.stringify(body) });
      const next = { code: entered.room.code, token: entered.token };
      saveSession(next);
      receive(entered.room);
      setSession(next);
    } catch (cause) {
      setError(reasonOf(cause));
    }
  }), [once, receive]);

  const send = useCallback((body: object) => once(async () => {
    if (!session) return;
    epoch.current += 1;
    try {
      const room = await request<RoomView>(`/api/rooms/${session.code}`, { method: "POST", headers: { "x-player-token": session.token }, body: JSON.stringify(body) });
      epoch.current += 1;
      receive(room);
    } catch (cause) {
      const reason = reasonOf(cause);
      // "stale" only means that the table moved on meanwhile: the next poll shows where it is.
      if (reason !== "stale") setError(reason);
    }
  }), [once, session, receive]);

  return { session, room: received?.room ?? null, deadline: received?.deadline ?? null, error, isLost, isBusy, enter, send, leave: quit };
}
