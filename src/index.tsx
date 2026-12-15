import {
  ButtonItem,
  DialogButton,
  Focusable,
  PanelSection,
  PanelSectionRow,
  SliderField,
  TextField,
  ToggleField,
  staticClasses,
} from "@decky/ui";
import { callable, definePlugin, routerHook } from "@decky/api";
import { useEffect, useRef, useState } from "react";
import { FaYoutube } from "react-icons/fa";
import { PipGlobal } from "./pip";
import { pipStore, usePipState } from "./store";

type VideoItem = {
  id: string;
  title: string;
  channel?: string;
  duration?: number;
  thumbnail: string;
};

type Tab = "home" | "search" | "settings" | "account";
const TABS: Tab[] = ["home", "search", "settings", "account"];

const search = callable<[query: string], { results?: VideoItem[]; error?: string }>("search");
const feed = callable<[kind: string], { results?: VideoItem[]; error?: string }>("feed");
const getStream = callable<
  [video_id: string, mode: string],
  { url?: string; video_url?: string; audio_url?: string; error?: string }
>("get_stream");
const importCookies = callable<[browser: string], { ok: boolean; error?: string }>(
  "import_cookies"
);
const accountStatus = callable<[], { logged_in: boolean; browser?: string }>(
  "account_status"
);
const getSettings = callable<
  [],
  {
    mode: string;
    volume: number;
    floating?: boolean;
    pip_size?: number;
    pip_position?: string;
    authuser?: number | null;
    quality?: string;
    seek_step?: number;
    rear_seek?: string;
  }
>("get_settings");
const setSetting = callable<[key: string, value: any], any>("set_setting");
const setPlayer = callable<[state: any], { ok: boolean; url: string }>("set_player");
const getProgress = callable<[], { t: number; d: number }>("get_progress");
const getAccountInfo = callable<
  [],
  { name?: string; handle?: string; avatar?: string; debug?: string }
>("get_account_info");
const playerControl = callable<
  [action: string, value?: any],
  { ok: boolean; paused: boolean }
>("player_control");

function fmtDuration(s?: number) {
  if (s === undefined || s === null || isNaN(s)) return "";
  if (!s) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const POSITIONS = ["bottom-right", "top-right", "bottom-left", "top-left"] as const;
const POSITION_LABELS: Record<string, string> = {
  "bottom-right": "Bottom right",
  "top-right": "Top right",
  "bottom-left": "Bottom left",
  "top-left": "Top left",
};

function Content() {
  const [tab, setTab] = useState<Tab>("home");
  const [focusedTab, setFocusedTab] = useState<Tab | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<VideoItem[]>(() => pipStore.get().queue);
  const [status, setStatus] = useState("");
  const [audioOnly, setAudioOnly] = useState(false);
  const [pendingVideo, setPendingVideo] = useState<VideoItem | null>(null);
  const [hideList, setHideList] = useState(false);
  const [progress, setProgress] = useState({ t: 0, d: 0 });
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      getProgress().then(setProgress).catch(() => {});
      setTick((x) => x + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  const localT = (() => {
    const base = pipStore.get().progressBase;
    if (!base.at) return 0;
    return pipStore.get().paused
      ? base.t
      : base.t + (Date.now() - base.at) / 1000;
  })();
  const displayT = progress.t > 0 ? progress.t : localT;
  const [volume, setVolume] = useState(0.8);
  const [nowPlaying, setNowPlaying] = useState<VideoItem | null>(
    () => pipStore.get().item
  );
  const [videoUrl, setVideoUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [browserName, setBrowserName] = useState("");
  const [authuser, setAuthuser] = useState<number | null>(null);
  const [quality, setQuality] = useState("480");
  const [seekStep, setSeekStep] = useState(10);
  const [rearSeek, setRearSeek] = useState("L4/R4");
  const [accountInfo, setAccountInfo] = useState<{
    name?: string;
    handle?: string;
    avatar?: string;
    debug?: string;
  } | null>(null);
  const pip = usePipState();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;

  const loadFeed = async (kind: string) => {
    setStatus("Loading videos...");
    const res = await feed(kind);
    if (res.error) {
      if (kind === "trending") {
        setStatus("Could not load: " + res.error);
        setResults([]);
      } else {
        setStatus("Log in from the Account tab to see your own feed. Showing trending:");
        const t = await feed("trending");
        setResults(t.results ?? []);
        pipStore.set({ queue: t.results ?? [] });
      }
    } else {
      setResults(res.results ?? []);
      pipStore.set({ queue: res.results ?? [] });
      setStatus(
        (res.results ?? []).length === 0
          ? "No videos returned. Make sure you are logged in to YouTube in Firefox, then use Login by Firefox in the Account tab."
          : ""
      );
    }
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setPendingVideo(null);
  };

  useEffect(() => {
    const focusTimer = setInterval(() => {
      const el = document.querySelector<HTMLElement>(
        "[class*='Focusable'] [tabindex], [tabindex]"
      );
      if (el && document.activeElement !== el) el.focus();
    }, 400);
    const stopFocus = setTimeout(() => clearInterval(focusTimer), 3000);
    return () => {
      clearInterval(focusTimer);
      clearTimeout(stopFocus);
    };
  }, []);

  useEffect(() => {
    if (tab === "account" && loggedIn && !accountInfo) {
      getAccountInfo()
        .then((info) => {
          if (info) setAccountInfo(info);
        })
        .catch(() => {});
    }
  }, [tab, loggedIn, accountInfo]);

  useEffect(() => {
    getSettings()
      .then((s) => {
        setAudioOnly(s.mode === "audio");
        setVolume(s.volume ?? 0.8);
        setAuthuser(s.authuser ?? null);
        setQuality(s.quality ?? "480");
        setSeekStep(s.seek_step ?? 10);
        setRearSeek(s.rear_seek ?? "L4/R4");
        pipStore.set({
          floating: s.floating ?? true,
          size: s.pip_size ?? 0.38,
          position: (s.pip_position as any) ?? "bottom-right",
        });
      })
      .catch(() => {});
    accountStatus()
      .then((a) => {
        setLoggedIn(a.logged_in);
        setBrowserName(a.browser ?? "");
      })
      .catch(() => {});
    loadFeed("recommended");
  }, []);

  // Keep separate inline video/audio streams in sync (non-floating mode).
  useEffect(() => {
    const v = videoRef.current;
    const a = audioRef.current;
    if (!v || !a || !audioUrl || audioOnly) return;
    const onPlay = () => a.play().catch(() => {});
    const onPause = () => a.pause();
    const onSeek = () => (a.currentTime = v.currentTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("seeking", onSeek);
    const iv = setInterval(() => {
      if (Math.abs(v.currentTime - a.currentTime) > 0.35)
        a.currentTime = v.currentTime;
    }, 1000);
    a.volume = volume;
    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("seeking", onSeek);
      clearInterval(iv);
    };
  }, [videoUrl, audioUrl, audioOnly]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const play = async (item: VideoItem, audio: boolean) => {
    pipStore.set({ progressBase: { t: 0, at: Date.now() } });
    setTab("home");
    setHideList(true);
    setTimeout(() => setHideList(false), 1200);
    if (results.length === 0) loadFeed("recommended");
    setProgress({ t: 0, d: 0 });
    setStatus("Preparing ad-free stream...");
    setNowPlaying(item);
    setVideoUrl("");
    setAudioUrl("");
    const res = await getStream(item.id, audio ? "audio" : "video");
    if (res.error) {
      setStatus("Playback failed: " + res.error);
      return;
    }
    const vUrl = audio ? "" : res.video_url ?? res.url ?? "";
    const aUrl = audio ? res.url ?? "" : res.audio_url ?? "";
    if (pipStore.get().floating) {
      const r = await setPlayer({
        mode: audio ? "audio" : "video",
        video_url: vUrl,
        audio_url: aUrl,
        thumbnail: item.thumbnail,
        title: item.title,
        volume,
      });
      pipStore.set({
        visible: true,
        url: r.url,
        title: item.title,
        audioOnly: audio,
        paused: false,
        item,
        queue: results,
      });
      setStatus("Playing in floating window. Close Quick Access and keep gaming.");
    } else {
      setVideoUrl(vUrl);
      setAudioUrl(aUrl);
      setStatus("");
    }
  };

  const stop = () => {
    playerControl("stop").catch(() => {});
    pipStore.set({ visible: false, paused: true });
    setVideoUrl("");
    setAudioUrl("");
    setNowPlaying(null);
    setStatus("");
  };

  const togglePause = async () => {
    const next = !pip.paused;
    pipStore.set({
      paused: next,
      progressBase: { t: displayT, at: Date.now() },
    });
    playerControl(next ? "pause" : "resume").catch(() => {});
  };

  const toggleMode = async (audio: boolean) => {
    setAudioOnly(audio);
    setSetting("mode", audio ? "audio" : "video").catch(() => {});
    if (nowPlaying) play(nowPlaying, audio);
  };

  const doImport = async (browser: string, label: string) => {
    setStatus(
      `Importing ${label} login... (trying profile + keyring combinations, may take a minute)`
    );
    const r = await importCookies(browser);
    setLoggedIn(r.ok);
    if (r.ok) setBrowserName(browser);
    setStatus(
      r.ok
        ? `Logged in via ${label}. Your feed is ready.`
        : `Failed: ${(r.error ?? "").split("\n")[0].slice(0, 220)}\nMake sure you are logged in to YouTube in ${label} (Desktop Mode), close ${label} completely, then try again.`
    );
    if (r.ok) {
      loadFeed("recommended");
      getAccountInfo()
        .then((info) => {
          if (info) setAccountInfo(info);
        })
        .catch(() => {});
    }
  };

  const tabBtn = (id: Tab, label: string) => (
    <Focusable
      key={id}
      onActivate={() => switchTab(id)}
      onClick={() => switchTab(id)}
      onFocus={(e: any) => {
        setFocusedTab(id);
        switchTab(id);
        const el = e?.currentTarget as HTMLElement | undefined;
        if (el) {
          el.scrollIntoView({ block: "start" });
          let p = el.parentElement;
          while (p) { if (p.scrollTop > 0) p.scrollTop = 0; p = p.parentElement; }
        }
      }}
      onBlur={() => setFocusedTab(null)}
      style={{
        flex: 1,
        minWidth: 0,
        padding: "10px 2px",
        borderRadius: "8px",
        textAlign: "center",
        fontSize: "13px",
        fontWeight: tab === id ? "bold" : "normal",
        background: tab === id ? "#c00" : "rgba(255,255,255,0.12)",
        color: "#fff",
        outline: focusedTab === id ? "3px solid #fff" : "none",
        outlineOffset: "2px",
        boxShadow: focusedTab === id ? "0 0 0 6px rgba(255,255,255,0.4)" : "none",
      }}
    >
      {label}
    </Focusable>
  );

  const smallBtn = (label: string, onClick: () => void) => (
    <Focusable
      key={label}
      onActivate={onClick}
      onClick={onClick}
      style={{
        flex: 1,
        minWidth: 0,
        padding: "10px 4px",
        borderRadius: "8px",
        textAlign: "center",
        fontSize: "15px",
        background: "rgba(255,255,255,0.12)",
        color: "#fff",
      }}
    >
      {label}
    </Focusable>
  );

  const playing = pip.visible || !!videoUrl || !!audioUrl;

  return (
    <Focusable
      flow-children="column"
    >
      <PanelSection>
        <PanelSectionRow>
          <Focusable flow-children="row" style={{ display: "flex", gap: "6px", width: "100%" }}>
            {tabBtn("home", "Home")}
            {tabBtn("search", "Search")}
            {tabBtn("settings", "Settings")}
            {tabBtn("account", loggedIn ? "Account ✓" : "Account")}
          </Focusable>
        </PanelSectionRow>
        {tab === "settings" && (
          <>
        <PanelSectionRow>
          <ToggleField
            label="Floating window over game"
            description="Keeps playing after you close Quick Access"
            checked={pip.floating}
            onChange={(v) => {
              pipStore.set({ floating: v });
              setSetting("floating", v).catch(() => {});
              if (!v) stop();
            }}
          />
        </PanelSectionRow>
        {pip.floating && (
          <>
            <PanelSectionRow>
              <SliderField
                label="Window size"
                value={pip.size}
                min={0.22}
                max={0.65}
                step={0.02}
                showValue={false}
                onChange={(v) => {
                  pipStore.set({ size: v });
                  setSetting("pip_size", v).catch(() => {});
                }}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem
                layout="below"
                onClick={() => {
                  const i = POSITIONS.indexOf(pip.position);
                  const next = POSITIONS[(i + 1) % POSITIONS.length];
                  pipStore.set({ position: next, customX: null, customY: null });
                  setSetting("pip_position", next).catch(() => {});
                }}
              >
                Position: {POSITION_LABELS[pip.position]}
              </ButtonItem>
            </PanelSectionRow>
            <PanelSectionRow>
              <div style={{ fontSize: "12px", opacity: 0.8 }}>
                Drag the floating window by its top bar to move it, and
                drag its bottom-right corner to resize it.
              </div>
            </PanelSectionRow>
          </>
        )}
        <PanelSectionRow>
          <ToggleField
            label="Audio only"
            description="Off for video, on for listening only"
            checked={audioOnly}
            onChange={toggleMode}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            onClick={() => {
              const opts = ["360", "480", "720"];
              const next = opts[(opts.indexOf(quality) + 1) % opts.length];
              setQuality(next);
              setSetting("quality", next).catch(() => {});
              setSetting("quality_chosen", true).catch(() => {});
              setStatus(
                `Quality set to ${next}p (applies to the next video). Lower = smoother in the floating window.`
              );
            }}
          >
            Video quality: {quality}p
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            onClick={() => {
              const opts = [5, 10, 15, 30];
              const next = opts[(opts.indexOf(seekStep) + 1) % opts.length];
              setSeekStep(next);
              setSetting("seek_step", next).catch(() => {});
              setStatus(`Seek step: ${next} seconds.`);
            }}
          >
            Seek step: {seekStep}s
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <SliderField
            label="Volume"
            value={Math.round(volume * 100)}
            min={0}
            max={100}
            step={5}
            showValue
            onChange={(v) => {
              const vol = v / 100;
              setVolume(vol);
              setSetting("volume", vol).catch(() => {});
              playerControl("volume", vol).catch(() => {});
            }}
          />
        </PanelSectionRow>
          </>
        )}
        {status && (
          <PanelSectionRow>
            <div style={{ fontSize: "12px", opacity: 0.85, whiteSpace: "pre-wrap" }}>
              {status}
            </div>
          </PanelSectionRow>
        )}
      </PanelSection>

      {playing && tab === "settings" && (
        <PanelSection title={audioOnly ? "Now playing (audio)" : "Now playing"}>
          {!pip.floating && nowPlaying && (
            <PanelSectionRow>
              <div style={{ width: "100%" }}>
                {audioOnly ? (
                  <>
                    <img
                      src={nowPlaying.thumbnail}
                      style={{ width: "100%", borderRadius: "8px" }}
                    />
                    <audio
                      ref={audioRef}
                      src={audioUrl}
                      controls
                      autoPlay
                      style={{ width: "100%" }}
                    />
                  </>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      controls
                      autoPlay
                      muted={!!audioUrl}
                      style={{ width: "100%", display: "block", borderRadius: "8px" }}
                    />
                    {audioUrl && <audio ref={audioRef} src={audioUrl} autoPlay />}
                  </>
                )}
              </div>
            </PanelSectionRow>
          )}
          <PanelSectionRow>
            <div style={{ fontSize: "12px" }}>{pip.title || nowPlaying?.title}</div>
          </PanelSectionRow>
          {pip.floating && (
            <PanelSectionRow>
              <ButtonItem
                layout="below"
                onClick={togglePause}
              >
                {pip.paused ? "Resume" : "Pause"}
              </ButtonItem>
            </PanelSectionRow>
          )}
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={stop}
            >
              Stop
            </ButtonItem>
          </PanelSectionRow>
        </PanelSection>
      )}

      {tab === "search" && (
        <PanelSection title="Search">
          <PanelSectionRow>
            <TextField
              label="Search YouTube"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </PanelSectionRow>
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={async () => {
                if (!query.trim()) return;
                setStatus("Searching...");
                const res = await search(query.trim());
                setResults(res.results ?? []);
                pipStore.set({ queue: res.results ?? [] });
      pipStore.set({ queue: res.results ?? [] });
                setStatus(res.error ? "Error: " + res.error : "");
              }}
            >
              Search
            </ButtonItem>
          </PanelSectionRow>
        </PanelSection>
      )}

      {tab === "account" && (
        <PanelSection title="Account">
          <PanelSectionRow>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>DeckyTube V1</div>
          </PanelSectionRow>
          <PanelSectionRow>
            <div style={{ fontSize: "13px", lineHeight: 1.6 }}>
              {loggedIn
                ? `Logged in via ${browserName || "browser"}. Home comes from your account.`
                : "Log in to YouTube in Firefox on the device (Desktop Mode), close Firefox, then come back and import the session. DeckyTube only uses it to load your feed — it never asks for your password."}
            </div>
          </PanelSectionRow>
          {(
            [["firefox", "Firefox"]] as const
          ).map(([browser, label]) => (
            <PanelSectionRow key={browser}>
              <ButtonItem
                layout="below"
                onClick={() => doImport(browser, label)}
              >
                Login by {label}
              </ButtonItem>
            </PanelSectionRow>
          ))}

        </PanelSection>
      )}

      {tab === "home" && playing && nowPlaying && (
        <div id="yt-now-playing">
        <PanelSection title="Now playing">
          <PanelSectionRow>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", width: "100%" }}>
              <img
                src={nowPlaying.thumbnail}
                style={{ width: "90px", borderRadius: "6px" }}
              />
              <div style={{ fontSize: "12px", lineHeight: 1.35 }}>
                {nowPlaying.title}
              </div>
            </div>
          </PanelSectionRow>
          <PanelSectionRow>
            <SliderField
              label={`${fmtDuration(displayT)} / ${fmtDuration(
                progress.d || nowPlaying.duration || 0
              )}`}
              value={Math.min(
                displayT,
                progress.d || nowPlaying.duration || 0
              )}
              min={0}
              max={Math.max(1, progress.d || nowPlaying.duration || 1)}
              step={1}
              showValue={false}
              onChange={(v) => {
                pipStore.set({
                  progressBase: { t: v, at: Date.now() },
                });
                setProgress((p) => ({ ...p, t: v }));
                playerControl("seek_to", v).catch(() => {});
              }}
            />
          </PanelSectionRow>
          <PanelSectionRow>
            <Focusable
              flow-children="row"
              style={{ display: "flex", gap: "4px", width: "100%" }}
            >
                {(
                  [
                    [
                      "⏮",
                      () => {
                        const q = pipStore.get().queue.length
                          ? pipStore.get().queue
                          : results;
                        const i = q.findIndex(
                          (r: any) => r.id === nowPlaying.id
                        );
                        if (q[i - 1]) play(q[i - 1], audioOnly);
                      },
                    ],
                    [
                      `-${seekStep}s`,
                      () => {
                        pipStore.set({
                          progressBase: {
                            t: Math.max(0, displayT - seekStep),
                            at: Date.now(),
                          },
                        });
                        playerControl("seek_back").catch(() => {});
                      },
                    ],
                    [pip.paused ? "▶" : "⏸", togglePause],
                    [
                      `+${seekStep}s`,
                      () => {
                        pipStore.set({
                          progressBase: {
                            t: displayT + seekStep,
                            at: Date.now(),
                          },
                        });
                        playerControl("seek_forward").catch(() => {});
                      },
                    ],
                    [
                      "⏭",
                      () => {
                        const q = pipStore.get().queue.length
                          ? pipStore.get().queue
                          : results;
                        const i = q.findIndex(
                          (r: any) => r.id === nowPlaying.id
                        );
                        if (q[i + 1]) play(q[i + 1], audioOnly);
                      },
                    ],
                    ["✖", stop],
                  ] as [string, () => void][]
                ).map(([label, onClick]) => (
                  <DialogButton
                    key={label}
                    onClick={onClick}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: "10px 2px",
                      fontSize: "15px",
                    }}
                  >
                    {label}
                  </DialogButton>
                ))}
            </Focusable>
          </PanelSectionRow>
        </PanelSection>
        </div>
      )}

      {(tab === "home" || tab === "search") && !hideList && (
        <PanelSection
          title={
            tab === "search" ? "Results" : "Recommended for you"
          }
        >
          {tab === "home" && (
            <PanelSectionRow>
              <ButtonItem
                layout="below"
                onClick={() => loadFeed("recommended")}
              >
                ⟳ Refresh
              </ButtonItem>
            </PanelSectionRow>
          )}
          {results.map((item) => (
            <PanelSectionRow key={item.id}>
              <div style={{ width: "100%" }}>
              <ButtonItem
                layout="below"
                onClick={() =>
                  setPendingVideo(pendingVideo?.id === item.id ? null : item)
                }
              >
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <img
                    src={item.thumbnail}
                    style={{ width: "110px", borderRadius: "6px" }}
                  />
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontSize: "13px", lineHeight: 1.35 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: "11px", opacity: 0.7 }}>
                      {item.channel} {fmtDuration(item.duration)}
                    </div>
                  </div>
                </div>
              </ButtonItem>
              {pendingVideo?.id === item.id && (
                <div style={{ width: "100%", marginTop: "6px" }}>
                  <ButtonItem
                    layout="below"
                    onClick={() => {
                      setPendingVideo(null);
                      setAudioOnly(false);
                      play(item, false);
                    }}
                  >
                    ▶ Video
                  </ButtonItem>
                  <ButtonItem
                    layout="below"
                    onClick={() => {
                      setPendingVideo(null);
                      setAudioOnly(true);
                      play(item, true);
                    }}
                  >
                    🎧 Audio
                  </ButtonItem>
                </div>
              )}
              </div>
            </PanelSectionRow>
          ))}
        </PanelSection>
      )}
    </Focusable>
  );
}

export default definePlugin(() => {
  // Global component: lives outside Quick Access, so the floating
  // window (and playback) survives closing the panel.
  routerHook.addGlobalComponent("YouTubeOverlayPip", PipGlobal);
  return {
    name: "DeckyTube",
    titleView: <div className={staticClasses.Title}>DeckyTube</div>,
    content: <Content />,
    icon: <FaYoutube />,
    onDismount() {
      routerHook.removeGlobalComponent("YouTubeOverlayPip");
    },
  };
});
