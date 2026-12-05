import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { LatLng } from '@/lib/survival/types';
import {
  NEARBY_ACTIVE_WINDOW_MS,
  NEARBY_PLAYER_RADIUS_M,
  NEARBY_PLAYER_SELECT_COLUMNS,
  NEARBY_POLL_INTERVAL_MS,
  PRESENCE_HEARTBEAT_MS,
  computeNearbyBoundingBox,
  isWithinNearbyRadius,
  presenceCell,
  publicPosition,
  shouldBroadcast,
  type EmoteId,
} from '@/lib/survival/presence';

export interface PeerPlayer {
  id: string;
  name: string;
  lat: number;
  lng: number;
  level: number;
  at: number;
  dominant_affinity?: string | null;
  sprite_key?: string | null;
}

interface NearbyPresenceRow {
  id: string;
  nickname: string;
  lat: number;
  lng: number;
  level: number;
  dominant_affinity: string | null;
  sprite_key: string | null;
  updated_at: string;
}

export type PeerEvent =
  | { type: 'emote'; from: string; to?: string; emote: EmoteId }
  | { type: 'attack'; from: string; to: string; dmg: number }
  | { type: 'ally'; from: string; to: string; name: string }
  | { type: 'duel'; from: string; to: string; name: string }
  | { type: 'duel-end'; from: string; to: string }
  | { type: 'vassal-req'; from: string; to: string; name: string }
  | { type: 'vassal-res'; from: string; to: string; name: string; accept: boolean }
  | { type: 'chat-req'; from: string; to: string; name: string }
  | { type: 'chat-res'; from: string; to: string; name: string; accept: boolean }
  | { type: 'chat-msg'; from: string; to: string; name: string; text: string };

function guestId() {
  let id = sessionStorage.getItem('survival-guest-id');
  if (!id) { id = `g-${crypto.randomUUID().slice(0, 8)}`; sessionStorage.setItem('survival-guest-id', id); }
  return id;
}

function isPageHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; status?: number };
  return (
    e.code === '42P01' ||
    e.code === 'PGRST205' ||
    e.status === 404 ||
    (typeof e.message === 'string' && e.message.includes('survival_player_presence'))
  );
}

/** Structural comparison ignoring volatile heartbeat timestamps so polling never flickers markers. */
function arePeersVisuallyEqual(a: PeerPlayer[], b: PeerPlayer[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.name !== y.name ||
      x.lat !== y.lat ||
      x.lng !== y.lng ||
      x.level !== y.level ||
      x.dominant_affinity !== y.dominant_affinity ||
      x.sprite_key !== y.sprite_key
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Low-traffic 500m multiplayer presence:
 * - Realtime room per ~500m cell for instant emotes/duels/ally broadcasts.
 * - Server-side 500m lat/lng bounding-box Supabase query + 3-min recency filter + exact Haversine <= 500m.
 * - Minimal column projection (never fetches save JSON/inventory/quests).
 * - Own-location pushes throttled to >= 15m movement or 15s max; nearby polling every 15s.
 * - Automatically pauses all network traffic while `document.visibilityState === 'hidden'`.
 */
export function useSurvivalPresence(
  enabled: boolean,
  pos: LatLng,
  level: number,
  onEvent: (e: PeerEvent) => void,
  chiefName?: string,
  base?: LatLng | null,
  dominantAffinity?: string | null,
  spriteKey?: string | null,
) {
  const baseRef = useRef(base); baseRef.current = base;
  const { user, profile } = useAuth();
  const selfId = user?.id ?? guestId();
  const name = chiefName?.trim() || profile?.display_name || user?.email?.split('@')[0] || `원시인${selfId.slice(-3)}`;
  const [peers, setPeers] = useState<PeerPlayer[]>([]);
  const chan = useRef<RealtimeChannel | null>(null);
  const lastBroadcast = useRef<{ pos: LatLng; at: number } | null>(null);
  const lastDbPush = useRef<{ pos: LatLng; at: number } | null>(null);
  const dbDisabledRef = useRef(false);
  const rtPeersRef = useRef<PeerPlayer[]>([]);
  const dbPeersRef = useRef<PeerPlayer[]>([]);
  const evRef = useRef(onEvent); evRef.current = onEvent;
  const posRef = useRef(pos); posRef.current = pos;
  const cell = presenceCell(pos);

  const commitMergedPeers = useCallback(() => {
    const center = posRef.current;
    const byId = new Map<string, PeerPlayer>();

    // DB peers first, then Realtime peers overwrite with freshest live state
    for (const p of dbPeersRef.current) {
      if (p.id !== selfId && isWithinNearbyRadius(center, p, NEARBY_PLAYER_RADIUS_M)) {
        byId.set(p.id, p);
      }
    }
    for (const p of rtPeersRef.current) {
      if (p.id !== selfId && isWithinNearbyRadius(center, p, NEARBY_PLAYER_RADIUS_M)) {
        const existing = byId.get(p.id);
        byId.set(p.id, existing ? { ...existing, ...p } : p);
      }
    }

    const merged = Array.from(byId.values()).sort((a, b) => a.id.localeCompare(b.id));
    setPeers((prev) => (arePeersVisuallyEqual(prev, merged) ? prev : merged));
  }, [selfId]);

  const pushOwnLocationToDb = useCallback(async (force = false) => {
    if (!user?.id || dbDisabledRef.current || isPageHidden()) return;
    const now = Date.now();
    const p = posRef.current;
    if (!force && !shouldBroadcast(lastDbPush.current, p, now)) return;
    lastDbPush.current = { pos: p, at: now };
    const shared = publicPosition(p, baseRef.current ?? null);
    try {
      // Table created via migration 20261206001000_create_survival_player_presence.sql
      const client = supabase as unknown as {
        from: (table: string) => {
          upsert: (row: Record<string, unknown>, opts?: { onConflict?: string }) => Promise<{ error: unknown }>;
        };
      };
      const { error } = await client.from('survival_player_presence').upsert(
        {
          id: user.id,
          nickname: name,
          lat: shared.lat,
          lng: shared.lng,
          level,
          dominant_affinity: dominantAffinity ?? null,
          sprite_key: spriteKey ?? null,
          updated_at: new Date(now).toISOString(),
        },
        { onConflict: 'id' },
      );
      if (error && isMissingTableError(error)) {
        dbDisabledRef.current = true;
      }
    } catch (e) {
      if (isMissingTableError(e)) dbDisabledRef.current = true;
    }
  }, [user?.id, name, level, dominantAffinity, spriteKey]);

  const pollNearbyFromDb = useCallback(async () => {
    if (!enabled || !user?.id || dbDisabledRef.current || isPageHidden()) return;
    const p = posRef.current;
    const box = computeNearbyBoundingBox(p, NEARBY_PLAYER_RADIUS_M);
    const activeSince = new Date(Date.now() - NEARBY_ACTIVE_WINDOW_MS).toISOString();
    try {
      const client = supabase as unknown as {
        from: (table: string) => {
          select: (cols: string) => {
            neq: (col: string, val: string) => {
              gte: (col: string, val: number | string) => {
                lte: (col: string, val: number | string) => {
                  gte: (col: string, val: number | string) => {
                    lte: (col: string, val: number | string) => {
                      gte: (col: string, val: string) => {
                        limit: (n: number) => Promise<{ data: NearbyPresenceRow[] | null; error: unknown }>;
                      };
                    };
                  };
                };
              };
            };
          };
        };
      };
      const { data, error } = await client
        .from('survival_player_presence')
        .select(NEARBY_PLAYER_SELECT_COLUMNS)
        .neq('id', selfId)
        .gte('lat', box.minLat)
        .lte('lat', box.maxLat)
        .gte('lng', box.minLng)
        .lte('lng', box.maxLng)
        .gte('updated_at', activeSince)
        .limit(40);

      if (error) {
        if (isMissingTableError(error)) dbDisabledRef.current = true;
        return;
      }

      const rows = (data ?? [])
        .filter((r) => isWithinNearbyRadius(p, { lat: r.lat, lng: r.lng }, NEARBY_PLAYER_RADIUS_M))
        .map<PeerPlayer>((r) => ({
          id: r.id,
          name: r.nickname,
          lat: r.lat,
          lng: r.lng,
          level: r.level,
          dominant_affinity: r.dominant_affinity,
          sprite_key: r.sprite_key,
          at: Date.parse(r.updated_at) || Date.now(),
        }));
      dbPeersRef.current = rows;
      commitMergedPeers();
    } catch (e) {
      if (isMissingTableError(e)) dbDisabledRef.current = true;
    }
  }, [enabled, user?.id, selfId, commitMergedPeers]);

  const track = useCallback(async (force = false) => {
    if (isPageHidden()) return;
    const c = chan.current;
    const now = Date.now();
    const p = posRef.current;

    void pushOwnLocationToDb(force);

    if (!c) return;
    if (!force && !shouldBroadcast(lastBroadcast.current, p, now)) return;
    lastBroadcast.current = { pos: p, at: now };
    const shared = publicPosition(p, baseRef.current ?? null);
    try {
      await c.track({
        id: selfId,
        name,
        lat: shared.lat,
        lng: shared.lng,
        level,
        dominant_affinity: dominantAffinity ?? null,
        sprite_key: spriteKey ?? null,
        at: now,
      });
    } catch (e) {
      console.warn('[survivalPresence] track failed', e);
    }
  }, [selfId, name, level, dominantAffinity, spriteKey, pushOwnLocationToDb]);

  useEffect(() => {
    if (!enabled) {
      rtPeersRef.current = [];
      dbPeersRef.current = [];
      setPeers([]);
      return;
    }
    const c = supabase.channel(`survival-cell-${cell}`, {
      config: { presence: { key: selfId }, broadcast: { self: false } },
    });
    const sync = () => {
      const st = c.presenceState<PeerPlayer>();
      rtPeersRef.current = Object.entries(st)
        .filter(([k]) => k !== selfId)
        .map(([, v]) => v[v.length - 1])
        .filter(Boolean);
      commitMergedPeers();
    };
    c.on('presence', { event: 'sync' }, sync)
      .on('broadcast', { event: 'peer' }, ({ payload }) => {
        const e = payload as PeerEvent;
        if (e.from === selfId) return;
        if ('to' in e && e.to && e.to !== selfId) return;
        evRef.current(e);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          lastBroadcast.current = null;
          void track(true);
        }
      });
    chan.current = c;
    return () => {
      chan.current = null;
      void supabase.removeChannel(c);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, cell, selfId]);

  // Throttled position updates (only pushes when >= 15m moved or >= 15s elapsed).
  useEffect(() => {
    if (!enabled) return;
    void track();
    commitMergedPeers();
  }, [enabled, pos, track, commitMergedPeers]);

  // Throttled heartbeat + 15s server-side bounding-box polling, paused while tab is hidden.
  useEffect(() => {
    if (!enabled) return;

    void pollNearbyFromDb();

    const heartbeatTimer = window.setInterval(() => {
      if (!isPageHidden()) void track();
    }, PRESENCE_HEARTBEAT_MS);

    const pollTimer = window.setInterval(() => {
      if (!isPageHidden()) void pollNearbyFromDb();
    }, NEARBY_POLL_INTERVAL_MS);

    const handleResume = () => {
      if (!isPageHidden()) {
        void track();
        void pollNearbyFromDb();
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(heartbeatTimer);
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [enabled, track, pollNearbyFromDb]);

  const send = useCallback((e: PeerEvent extends infer T ? T extends PeerEvent ? Omit<T, 'from'> : never : never) => {
    const c = chan.current;
    if (!c) return false;
    void c.send({ type: 'broadcast', event: 'peer', payload: { ...e, from: selfId } });
    return true;
  }, [selfId]);

  return { peers, selfId, name, send };
}
