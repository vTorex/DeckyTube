import { Router, findModuleChild, getGamepadNavigationTrees } from "@decky/ui";
import { useEffect, useState } from "react";
import { pipStore, usePipState } from "./store";
import { callable } from "@decky/api";

const setWindowBounds = callable<
  [x: number, y: number, w: number, h: number, visible: boolean],
  { ok: boolean }
>("set_window_bounds");
const getStream = callable<[id: string, mode: string], any>("get_stream");
const setPlayer = callable<[state: any], { ok: boolean; url: string }>("set_player");
const getTransform = callable<
  [],
  { seq: number; cx: number; cy: number; cw: number; iw: number }
>("get_transform");

// Floating window over the game.
// Technique: a Steam browser view kept on the notification composition
// layer, the same approach as decky-pip / Couch PiP (BSD-3-Clause,
// Ross Squires / CaraJean206). The controller stays with the game.

enum UIComposition {
  Hidden = 0,
  Notification = 1,
  Overlay = 2,
  Opaque = 3,
  OverlayKeyboard = 4,
}

const isCompositionHook = (fn: any) => {
  if (typeof fn !== "function") return false;
  const src = fn.toString();
  return (
    src.includes("AddMinimumCompositionStateRequest") &&
    src.includes("ChangeMinimumCompositionStateRequest") &&
    src.includes("RemoveMinimumCompositionStateRequest") &&
    !src.includes("m_mapCompositionStateRequests")
  );
};

const findCompositionHook = (): ((c: UIComposition) => void) | null => {
  try {
    return (
      findModuleChild?.((m: any) => {
        if (typeof m !== "object" || !m) return undefined;
        for (const prop in m) if (isCompositionHook(m[prop])) return m[prop];
      }) ?? null
    );
  } catch {
    return null;
  }
};
const moduleCompositionHook = findCompositionHook();

const REQUEST_NAME = "YouTubeOverlay";

const compositionStore = (): any => {
  const stores = [
    (Router as any).WindowStore?.GamepadUIMainWindowInstance,
    (window as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance,
  ];
  for (const w of stores) {
    const store = w?.CompositionStateStore ?? w?.m_CompositionStateStore;
    if (
      typeof store?.AddMinimumCompositionStateRequest === "function" &&
      typeof store?.RemoveMinimumCompositionStateRequest === "function"
    )
      return store;
  }
  return null;
};

const OverGame = () => {
  const [store] = useState(compositionStore);
  useEffect(() => {
    if (!store) return;
    try {
      store.AddMinimumCompositionStateRequest(
        UIComposition.Notification,
        REQUEST_NAME
      );
    } catch {
      return;
    }
    return () => {
      try {
        store.RemoveMinimumCompositionStateRequest(
          UIComposition.Notification,
          REQUEST_NAME
        );
      } catch {}
    };
  }, [store]);
  if (!store && moduleCompositionHook) {
    moduleCompositionHook(UIComposition.Notification);
  }
  return null;
};

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const getScreen = () => {
  const root: any = Router.WindowStore?.GamepadUIMainWindowInstance;
  const win = root?.BrowserWindow ?? null;
  if (win && win.innerWidth > 0 && win.innerHeight > 0) {
    return { width: win.innerWidth, height: win.innerHeight };
  }
  return { width: 854, height: 534 }; // Steam Deck UI size fallback
};

const obstructionWidths = () => {
  try {
    const trees = getGamepadNavigationTrees();
    const widthOf = (id: string) => {
      const win = trees.find((t: any) => t?.id === id)?.m_Root?.m_element
        ?.ownerDocument?.defaultView;
      return win && !win.document.hidden ? win.outerWidth : 0;
    };
    return { nav: widthOf("MainNavMenuContainer"), qam: widthOf("QuickAccess-NA") };
  } catch {
    return { nav: 0, qam: 0 };
  }
};

const Browser = ({
  url,
  visible,
  bounds,
}: {
  url: string;
  visible: boolean;
  bounds: Rect;
}) => {
  const [{ view, browser }] = useState(() => {
    const root: any = Router.WindowStore?.GamepadUIMainWindowInstance;
    const view = root.CreateBrowserView("youtube-overlay");
    return { view, browser: view.GetBrowser() };
  });

  useEffect(() => {
    browser.SetVisible(visible);
  }, [visible]);

  // Keep handing controller focus back to the game / Steam menus.
  useEffect(() => {
    const release = () => {
      try {
        browser.SetFocus?.(false);
      } catch {}
    };
    release();
    const timer = setInterval(release, 1000);
    return () => clearInterval(timer);
  }, [url, visible]);

  useEffect(() => {
    view.LoadURL(url);
  }, [url]);

  useEffect(() => {
    browser.SetBounds(
      Math.round(bounds.x),
      Math.round(bounds.y),
      Math.round(bounds.width),
      Math.round(bounds.height)
    );
  }, [bounds.x, bounds.y, bounds.width, bounds.height]);

  useEffect(
    () => () => {
      try {
        view.Destroy();
      } catch {}
    },
    []
  );

  return null;
};

export const PipGlobal = () => {
  const pip = usePipState();
  const [obs, setObs] = useState(obstructionWidths);

  // Touch drag/resize deltas from the player page over a websocket
  // relay in the backend: instant, no polling.
  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    const connect = () => {
      try {
        ws = new WebSocket("ws://127.0.0.1:28766");
      } catch {
        return;
      }
      ws.onmessage = (ev) => {
        try {
          const t = JSON.parse(ev.data);
          if (t.action === "ended") {
            const cur = pipStore.get() as any;
            if (cur.autoplay === false) return;
            const q = cur.queue || [];
            if (!q.length || !cur.item) return;
            const idx = q.findIndex((x: any) => x.id === cur.item.id);
            const next = q[(idx + 1) % q.length];
            const audio = !!cur.audioOnly;
            getStream(next.id, audio ? "audio" : "video").then(async (res: any) => {
              if (!res || res.error) return;
              const r = await setPlayer({
                mode: audio ? "audio" : "video",
                video_url: audio ? "" : res.video_url ?? res.url ?? "",
                audio_url: audio ? res.url ?? "" : res.audio_url ?? "",
                thumbnail: next.thumbnail,
                title: next.title,
                volume: 0.8,
              });
              pipStore.set({ visible: true, url: r.url, title: next.title, item: next, paused: false, progressBase: { t: 0, at: Date.now() } } as any);
            }).catch(() => {});
            return;
          }
          if (t.action === "close") {
            pipStore.set({ visible: false, paused: true, item: null });
            return;
          }
          if (t.action === "fullscreen") {
            const cur = pipStore.get() as any;
            if (cur._fs) {
              pipStore.set({ size: cur._prevSize ?? 0.38, customX: cur._prevX ?? null, customY: cur._prevY ?? null, _fs: false } as any);
            } else {
              pipStore.set({ _prevSize: cur.size, _prevX: cur.customX, _prevY: cur.customY, size: 1, customX: 0, customY: 0, _fs: true } as any);
            }
            return;
          }
          if (t.fx || t.fy) {
            const cur0 = pipStore.get();
            const screen0 = getScreen();
            const width0 = screen0.width * cur0.size;
            const height0 = cur0.audioOnly
              ? Math.max(64, width0 * 0.28)
              : (width0 * 9) / 16;
            const baseX0 =
              cur0.customX !== null
                ? cur0.customX
                : cur0.position.includes("right")
                  ? 1 - cur0.size - 12 / screen0.width
                  : 12 / screen0.width;
            const baseY0 =
              cur0.customY !== null
                ? cur0.customY
                : cur0.position.includes("bottom")
                  ? 1 - height0 / screen0.height - 12 / screen0.height
                  : 12 / screen0.height;
            pipStore.set({
              customX: Math.max(0, Math.min(0.95, baseX0 + (t.fx || 0))),
              customY: Math.max(0, Math.min(0.95, baseY0 + (t.fy || 0))),
            });
            return;
          }
          let dx = t.dx || 0;
          let dy = t.dy || 0;
          let dw = t.dw || 0;
          if (!dx && !dy && !dw) return;
          const screen = getScreen();
          const cur = pipStore.get();
          const width = screen.width * cur.size;
          if (t.iw > 0) {
            const scale = width / t.iw;
            dx *= scale;
            dy *= scale;
            dw *= scale;
          }
          const height = cur.audioOnly
            ? Math.max(64, width * 0.28)
            : (width * 9) / 16;
          const baseX =
            cur.customX !== null
              ? cur.customX * screen.width
              : cur.position.includes("right")
                ? screen.width - width - 12
                : 12;
          const baseY =
            cur.customY !== null
              ? cur.customY * screen.height
              : cur.position.includes("bottom")
                ? screen.height - height - 12
                : 12;
          pipStore.set({
            customX: Math.max(0, Math.min(0.95, (baseX + dx) / screen.width)),
            customY: Math.max(0, Math.min(0.95, (baseY + dy) / screen.height)),
            size: Math.max(0.18, Math.min(0.8, cur.size + dw / screen.width)),
          });
        } catch {}
      };
      ws.onclose = () => {
        if (!closed) setTimeout(connect, 2000);
      };
    };
    connect();
    // Fallback: poll the player server directly (in case the Steam UI
    // blocks the websocket). Cumulative counters, deduped by lastSeq.
    let lastSeq = -1;
    let lastCx = 0;
    let lastCy = 0;
    let lastCw = 0;
    const poll = setInterval(async () => {
      if (!pipStore.get().visible) return;
      try {
        const r = await fetch("http://127.0.0.1:28765/transform.json");
        const t = await r.json();
        if (lastSeq === -1) {
          lastSeq = t.seq;
          lastCx = t.cx;
          lastCy = t.cy;
          lastCw = t.cw;
          return;
        }
        if (t.seq === lastSeq) return;
        const dx0 = t.cx - lastCx;
        const dy0 = t.cy - lastCy;
        const dw0 = t.cw - lastCw;
        lastSeq = t.seq;
        lastCx = t.cx;
        lastCy = t.cy;
        lastCw = t.cw;
        if (ws && ws.readyState === 1) return; // ws path already applied
        let dx = dx0;
        let dy = dy0;
        let dw = dw0;
        const screen = getScreen();
        const cur = pipStore.get();
        const width = screen.width * cur.size;
        if (t.iw > 0) {
          const scale = width / t.iw;
          dx *= scale;
          dy *= scale;
          dw *= scale;
        }
        const height = cur.audioOnly
          ? Math.max(64, width * 0.28)
          : (width * 9) / 16;
        const baseX =
          cur.customX !== null
            ? cur.customX * screen.width
            : cur.position.includes("right")
              ? screen.width - width - 12
              : 12;
        const baseY =
          cur.customY !== null
            ? cur.customY * screen.height
            : cur.position.includes("bottom")
              ? screen.height - height - 12
              : 12;
        pipStore.set({
          customX: Math.max(0, Math.min(0.95, (baseX + dx) / screen.width)),
          customY: Math.max(0, Math.min(0.95, (baseY + dy) / screen.height)),
          size: Math.max(0.18, Math.min(0.8, cur.size + dw / screen.width)),
        });
      } catch {}
    }, 33);
    return () => {
      closed = true;
      clearInterval(poll);
      ws?.close();
    };
  }, []);

  useEffect(() => {
    const screen = getScreen();
    const width = screen.width * pip.size;
    const height = pip.audioOnly
      ? Math.max(64, width * 0.28)
      : (width * 9) / 16;
    const x =
      pip.customX !== null
        ? pip.customX
        : pip.position.includes("right")
          ? 1 - pip.size - 12 / screen.width
          : 12 / screen.width;
    const y =
      pip.customY !== null
        ? pip.customY
        : pip.position.includes("bottom")
          ? 1 - height / screen.height - 12 / screen.height
          : 12 / screen.height;
    setWindowBounds(
      x,
      y,
      pip.size,
      height / screen.height,
      pip.visible && !pip.signin
    ).catch(() => {});
  }, [pip.visible, pip.customX, pip.customY, pip.size, pip.position, pip.audioOnly, pip.signin]);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = obstructionWidths();
      setObs((cur) =>
        cur.nav === next.nav && cur.qam === next.qam ? cur : next
      );
    }, 300);
    return () => clearInterval(timer);
  }, []);

  if (!pip.visible || !pip.url) return null;

  const screen = getScreen();
  const margin = 12;
  // Available area avoiding Steam's side menus when they're open.
  const avail: Rect = {
    x: obs.nav,
    y: 0,
    width: screen.width - obs.nav - obs.qam,
    height: screen.height,
  };

  const width = pip.signin
    ? screen.width * 0.94
    : Math.min(screen.width * pip.size, avail.width - margin * 2);
  const height = pip.signin
    ? screen.height * 0.94
    : pip.audioOnly
      ? Math.max(64, width * 0.28)
      : (width * 9) / 16;

  let x = avail.x + margin;
  let y = margin;
  if (pip.position.includes("right"))
    x = avail.x + avail.width - width - margin;
  if (pip.position.includes("bottom"))
    y = avail.y + avail.height - height - margin;
  if (pip.signin) {
    x = (screen.width - width) / 2;
    y = (screen.height - height) / 2;
  } else {
    if (pip.customX !== null) x = pip.customX * screen.width;
    if (pip.customY !== null) y = pip.customY * screen.height;
  }
  x = Math.max(0, Math.min(screen.width - 60, x));
  y = Math.max(0, Math.min(screen.height - 40, y));

  return (
    <>
      <OverGame />
      <Browser url={pip.url} visible={true} bounds={{ x, y, width, height }} />
    </>
  );
};
