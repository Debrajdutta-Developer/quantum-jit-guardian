import { useEffect, useState } from "react";

export type ChannelDiag = {
  tag: string;
  name: string;
  status: string;
  lastEventAt: number | null;
  createdAt: number;
};

type Listener = () => void;
const channels = new Map<string, ChannelDiag>();
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export const diag = {
  register(tag: string, name: string) {
    channels.set(name, { tag, name, status: "INIT", lastEventAt: null, createdAt: Date.now() });
    emit();
  },
  setStatus(name: string, status: string) {
    const c = channels.get(name);
    if (c) { c.status = status; emit(); }
  },
  markEvent(name: string) {
    const c = channels.get(name);
    if (c) { c.lastEventAt = Date.now(); emit(); }
  },
  remove(name: string) {
    channels.delete(name);
    emit();
  },
  snapshot(): ChannelDiag[] {
    return Array.from(channels.values());
  },
};

export function useRealtimeDiagnostics() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return diag.snapshot();
}
