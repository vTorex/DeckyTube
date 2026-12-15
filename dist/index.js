const manifest = {"name":"DeckyTube"};
const API_VERSION = 3;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const routerHook = api.routerHook;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaYoutube (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z"},"child":[]}]})(props);
}

let state = {
    visible: false,
    url: "",
    size: 0.38,
    position: "bottom-right",
    title: "",
    audioOnly: false,
    paused: false,
    floating: true,
    customX: null,
    customY: null,
    signin: false,
    item: null,
    queue: [],
    progressBase: { t: 0, at: 0 },
};
const listeners = new Set();
const pipStore = {
    get: () => state,
    set(patch) {
        state = { ...state, ...patch };
        listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
        listeners.add(fn);
        return () => {
            listeners.delete(fn);
        };
    },
};
function usePipState() {
    const [s, setS] = SP_REACT.useState(pipStore.get());
    SP_REACT.useEffect(() => pipStore.subscribe(setS), []);
    return s;
}

const setWindowBounds = callable("set_window_bounds");
const getStream$1 = callable("get_stream");
const setPlayer$1 = callable("set_player");
callable("get_transform");
// Floating window over the game.
// Technique: a Steam browser view kept on the notification composition
// layer, the same approach as decky-pip / Couch PiP (BSD-3-Clause,
// Ross Squires / CaraJean206). The controller stays with the game.
var UIComposition;
(function (UIComposition) {
    UIComposition[UIComposition["Hidden"] = 0] = "Hidden";
    UIComposition[UIComposition["Notification"] = 1] = "Notification";
    UIComposition[UIComposition["Overlay"] = 2] = "Overlay";
    UIComposition[UIComposition["Opaque"] = 3] = "Opaque";
    UIComposition[UIComposition["OverlayKeyboard"] = 4] = "OverlayKeyboard";
})(UIComposition || (UIComposition = {}));
const isCompositionHook = (fn) => {
    if (typeof fn !== "function")
        return false;
    const src = fn.toString();
    return (src.includes("AddMinimumCompositionStateRequest") &&
        src.includes("ChangeMinimumCompositionStateRequest") &&
        src.includes("RemoveMinimumCompositionStateRequest") &&
        !src.includes("m_mapCompositionStateRequests"));
};
const findCompositionHook = () => {
    try {
        return (DFL.findModuleChild?.((m) => {
            if (typeof m !== "object" || !m)
                return undefined;
            for (const prop in m)
                if (isCompositionHook(m[prop]))
                    return m[prop];
        }) ?? null);
    }
    catch {
        return null;
    }
};
const moduleCompositionHook = findCompositionHook();
const REQUEST_NAME = "YouTubeOverlay";
const compositionStore = () => {
    const stores = [
        DFL.Router.WindowStore?.GamepadUIMainWindowInstance,
        window.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance,
    ];
    for (const w of stores) {
        const store = w?.CompositionStateStore ?? w?.m_CompositionStateStore;
        if (typeof store?.AddMinimumCompositionStateRequest === "function" &&
            typeof store?.RemoveMinimumCompositionStateRequest === "function")
            return store;
    }
    return null;
};
const OverGame = () => {
    const [store] = SP_REACT.useState(compositionStore);
    SP_REACT.useEffect(() => {
        if (!store)
            return;
        try {
            store.AddMinimumCompositionStateRequest(UIComposition.Notification, REQUEST_NAME);
        }
        catch {
            return;
        }
        return () => {
            try {
                store.RemoveMinimumCompositionStateRequest(UIComposition.Notification, REQUEST_NAME);
            }
            catch { }
        };
    }, [store]);
    if (!store && moduleCompositionHook) {
        moduleCompositionHook(UIComposition.Notification);
    }
    return null;
};
const getScreen = () => {
    const root = DFL.Router.WindowStore?.GamepadUIMainWindowInstance;
    const win = root?.BrowserWindow ?? null;
    if (win && win.innerWidth > 0 && win.innerHeight > 0) {
        return { width: win.innerWidth, height: win.innerHeight };
    }
    return { width: 854, height: 534 }; // Steam Deck UI size fallback
};
const obstructionWidths = () => {
    try {
        const trees = DFL.getGamepadNavigationTrees();
        const widthOf = (id) => {
            const win = trees.find((t) => t?.id === id)?.m_Root?.m_element
                ?.ownerDocument?.defaultView;
            return win && !win.document.hidden ? win.outerWidth : 0;
        };
        return { nav: widthOf("MainNavMenuContainer"), qam: widthOf("QuickAccess-NA") };
    }
    catch {
        return { nav: 0, qam: 0 };
    }
};
const Browser = ({ url, visible, bounds, }) => {
    const [{ view, browser }] = SP_REACT.useState(() => {
        const root = DFL.Router.WindowStore?.GamepadUIMainWindowInstance;
        const view = root.CreateBrowserView("youtube-overlay");
        return { view, browser: view.GetBrowser() };
    });
    SP_REACT.useEffect(() => {
        browser.SetVisible(visible);
    }, [visible]);
    // Keep handing controller focus back to the game / Steam menus.
    SP_REACT.useEffect(() => {
        const release = () => {
            try {
                browser.SetFocus?.(false);
            }
            catch { }
        };
        release();
        const timer = setInterval(release, 1000);
        return () => clearInterval(timer);
    }, [url, visible]);
    SP_REACT.useEffect(() => {
        view.LoadURL(url);
    }, [url]);
    SP_REACT.useEffect(() => {
        browser.SetBounds(Math.round(bounds.x), Math.round(bounds.y), Math.round(bounds.width), Math.round(bounds.height));
    }, [bounds.x, bounds.y, bounds.width, bounds.height]);
    SP_REACT.useEffect(() => () => {
        try {
            view.Destroy();
        }
        catch { }
    }, []);
    return null;
};
const PipGlobal = () => {
    const pip = usePipState();
    const [obs, setObs] = SP_REACT.useState(obstructionWidths);
    // Touch drag/resize deltas from the player page over a websocket
    // relay in the backend: instant, no polling.
    SP_REACT.useEffect(() => {
        let ws = null;
        let closed = false;
        const connect = () => {
            try {
                ws = new WebSocket("ws://127.0.0.1:28766");
            }
            catch {
                return;
            }
            ws.onmessage = (ev) => {
                try {
                    const t = JSON.parse(ev.data);
                    if (t.action === "ended") {
                        const cur = pipStore.get();
                        if (cur.autoplay === false)
                            return;
                        const q = cur.queue || [];
                        if (!q.length || !cur.item)
                            return;
                        const idx = q.findIndex((x) => x.id === cur.item.id);
                        const next = q[(idx + 1) % q.length];
                        const audio = !!cur.audioOnly;
                        getStream$1(next.id, audio ? "audio" : "video").then(async (res) => {
                            if (!res || res.error)
                                return;
                            const r = await setPlayer$1({
                                mode: audio ? "audio" : "video",
                                video_url: audio ? "" : res.video_url ?? res.url ?? "",
                                audio_url: audio ? res.url ?? "" : res.audio_url ?? "",
                                thumbnail: next.thumbnail,
                                title: next.title,
                                volume: 0.8,
                            });
                            pipStore.set({ visible: true, url: r.url, title: next.title, item: next, paused: false, progressBase: { t: 0, at: Date.now() } });
                        }).catch(() => { });
                        return;
                    }
                    if (t.action === "close") {
                        pipStore.set({ visible: false, paused: true, item: null });
                        return;
                    }
                    if (t.action === "fullscreen") {
                        const cur = pipStore.get();
                        if (cur._fs) {
                            pipStore.set({ size: cur._prevSize ?? 0.38, customX: cur._prevX ?? null, customY: cur._prevY ?? null, _fs: false });
                        }
                        else {
                            pipStore.set({ _prevSize: cur.size, _prevX: cur.customX, _prevY: cur.customY, size: 1, customX: 0, customY: 0, _fs: true });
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
                        const baseX0 = cur0.customX !== null
                            ? cur0.customX
                            : cur0.position.includes("right")
                                ? 1 - cur0.size - 12 / screen0.width
                                : 12 / screen0.width;
                        const baseY0 = cur0.customY !== null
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
                    if (!dx && !dy && !dw)
                        return;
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
                    const baseX = cur.customX !== null
                        ? cur.customX * screen.width
                        : cur.position.includes("right")
                            ? screen.width - width - 12
                            : 12;
                    const baseY = cur.customY !== null
                        ? cur.customY * screen.height
                        : cur.position.includes("bottom")
                            ? screen.height - height - 12
                            : 12;
                    pipStore.set({
                        customX: Math.max(0, Math.min(0.95, (baseX + dx) / screen.width)),
                        customY: Math.max(0, Math.min(0.95, (baseY + dy) / screen.height)),
                        size: Math.max(0.18, Math.min(0.8, cur.size + dw / screen.width)),
                    });
                }
                catch { }
            };
            ws.onclose = () => {
                if (!closed)
                    setTimeout(connect, 2000);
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
            if (!pipStore.get().visible)
                return;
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
                if (t.seq === lastSeq)
                    return;
                const dx0 = t.cx - lastCx;
                const dy0 = t.cy - lastCy;
                const dw0 = t.cw - lastCw;
                lastSeq = t.seq;
                lastCx = t.cx;
                lastCy = t.cy;
                lastCw = t.cw;
                if (ws && ws.readyState === 1)
                    return; // ws path already applied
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
                const baseX = cur.customX !== null
                    ? cur.customX * screen.width
                    : cur.position.includes("right")
                        ? screen.width - width - 12
                        : 12;
                const baseY = cur.customY !== null
                    ? cur.customY * screen.height
                    : cur.position.includes("bottom")
                        ? screen.height - height - 12
                        : 12;
                pipStore.set({
                    customX: Math.max(0, Math.min(0.95, (baseX + dx) / screen.width)),
                    customY: Math.max(0, Math.min(0.95, (baseY + dy) / screen.height)),
                    size: Math.max(0.18, Math.min(0.8, cur.size + dw / screen.width)),
                });
            }
            catch { }
        }, 33);
        return () => {
            closed = true;
            clearInterval(poll);
            ws?.close();
        };
    }, []);
    SP_REACT.useEffect(() => {
        const screen = getScreen();
        const width = screen.width * pip.size;
        const height = pip.audioOnly
            ? Math.max(64, width * 0.28)
            : (width * 9) / 16;
        const x = pip.customX !== null
            ? pip.customX
            : pip.position.includes("right")
                ? 1 - pip.size - 12 / screen.width
                : 12 / screen.width;
        const y = pip.customY !== null
            ? pip.customY
            : pip.position.includes("bottom")
                ? 1 - height / screen.height - 12 / screen.height
                : 12 / screen.height;
        setWindowBounds(x, y, pip.size, height / screen.height, pip.visible && !pip.signin).catch(() => { });
    }, [pip.visible, pip.customX, pip.customY, pip.size, pip.position, pip.audioOnly, pip.signin]);
    SP_REACT.useEffect(() => {
        const timer = setInterval(() => {
            const next = obstructionWidths();
            setObs((cur) => cur.nav === next.nav && cur.qam === next.qam ? cur : next);
        }, 300);
        return () => clearInterval(timer);
    }, []);
    if (!pip.visible || !pip.url)
        return null;
    const screen = getScreen();
    const margin = 12;
    // Available area avoiding Steam's side menus when they're open.
    const avail = {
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
    }
    else {
        if (pip.customX !== null)
            x = pip.customX * screen.width;
        if (pip.customY !== null)
            y = pip.customY * screen.height;
    }
    x = Math.max(0, Math.min(screen.width - 60, x));
    y = Math.max(0, Math.min(screen.height - 40, y));
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(OverGame, {}), SP_JSX.jsx(Browser, { url: pip.url, visible: true, bounds: { x, y, width, height } })] }));
};

const search = callable("search");
const feed = callable("feed");
const getStream = callable("get_stream");
const importCookies = callable("import_cookies");
const accountStatus = callable("account_status");
const getSettings = callable("get_settings");
const setSetting = callable("set_setting");
const setPlayer = callable("set_player");
const getProgress = callable("get_progress");
const getAccountInfo = callable("get_account_info");
const playerControl = callable("player_control");
function fmtDuration(s) {
    if (s === undefined || s === null || isNaN(s))
        return "";
    if (!s)
        return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
}
const POSITIONS = ["bottom-right", "top-right", "bottom-left", "top-left"];
const POSITION_LABELS = {
    "bottom-right": "Bottom right",
    "top-right": "Top right",
    "bottom-left": "Bottom left",
    "top-left": "Top left",
};
function Content() {
    const [tab, setTab] = SP_REACT.useState("home");
    const [focusedTab, setFocusedTab] = SP_REACT.useState(null);
    const [query, setQuery] = SP_REACT.useState("");
    const [results, setResults] = SP_REACT.useState(() => pipStore.get().queue);
    const [status, setStatus] = SP_REACT.useState("");
    const [audioOnly, setAudioOnly] = SP_REACT.useState(false);
    const [pendingVideo, setPendingVideo] = SP_REACT.useState(null);
    const [hideList, setHideList] = SP_REACT.useState(false);
    const [progress, setProgress] = SP_REACT.useState({ t: 0, d: 0 });
    const [, setTick] = SP_REACT.useState(0);
    SP_REACT.useEffect(() => {
        const timer = setInterval(() => {
            getProgress().then(setProgress).catch(() => { });
            setTick((x) => x + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, []);
    const localT = (() => {
        const base = pipStore.get().progressBase;
        if (!base.at)
            return 0;
        return pipStore.get().paused
            ? base.t
            : base.t + (Date.now() - base.at) / 1000;
    })();
    const displayT = progress.t > 0 ? progress.t : localT;
    const [volume, setVolume] = SP_REACT.useState(0.8);
    const [nowPlaying, setNowPlaying] = SP_REACT.useState(() => pipStore.get().item);
    const [videoUrl, setVideoUrl] = SP_REACT.useState("");
    const [audioUrl, setAudioUrl] = SP_REACT.useState("");
    const [loggedIn, setLoggedIn] = SP_REACT.useState(false);
    const [browserName, setBrowserName] = SP_REACT.useState("");
    const [authuser, setAuthuser] = SP_REACT.useState(null);
    const [quality, setQuality] = SP_REACT.useState("480");
    const [seekStep, setSeekStep] = SP_REACT.useState(10);
    const [rearSeek, setRearSeek] = SP_REACT.useState("L4/R4");
    const [accountInfo, setAccountInfo] = SP_REACT.useState(null);
    const pip = usePipState();
    const videoRef = SP_REACT.useRef(null);
    const audioRef = SP_REACT.useRef(null);
    const tabRef = SP_REACT.useRef(tab);
    tabRef.current = tab;
    const loadFeed = async (kind) => {
        setStatus("Loading videos...");
        const res = await feed(kind);
        if (res.error) {
            {
                setStatus("Log in from the Account tab to see your own feed. Showing trending:");
                const t = await feed("trending");
                setResults(t.results ?? []);
                pipStore.set({ queue: t.results ?? [] });
            }
        }
        else {
            setResults(res.results ?? []);
            pipStore.set({ queue: res.results ?? [] });
            setStatus((res.results ?? []).length === 0
                ? "No videos returned. Make sure you are logged in to YouTube in Firefox, then use Login by Firefox in the Account tab."
                : "");
        }
    };
    const switchTab = (next) => {
        setTab(next);
        setPendingVideo(null);
    };
    SP_REACT.useEffect(() => {
        const focusTimer = setInterval(() => {
            const el = document.querySelector("[class*='Focusable'] [tabindex], [tabindex]");
            if (el && document.activeElement !== el)
                el.focus();
        }, 400);
        const stopFocus = setTimeout(() => clearInterval(focusTimer), 3000);
        return () => {
            clearInterval(focusTimer);
            clearTimeout(stopFocus);
        };
    }, []);
    SP_REACT.useEffect(() => {
        if (tab === "account" && loggedIn && !accountInfo) {
            getAccountInfo()
                .then((info) => {
                if (info)
                    setAccountInfo(info);
            })
                .catch(() => { });
        }
    }, [tab, loggedIn, accountInfo]);
    SP_REACT.useEffect(() => {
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
                position: s.pip_position ?? "bottom-right",
            });
        })
            .catch(() => { });
        accountStatus()
            .then((a) => {
            setLoggedIn(a.logged_in);
            setBrowserName(a.browser ?? "");
        })
            .catch(() => { });
        loadFeed("recommended");
    }, []);
    // Keep separate inline video/audio streams in sync (non-floating mode).
    SP_REACT.useEffect(() => {
        const v = videoRef.current;
        const a = audioRef.current;
        if (!v || !a || !audioUrl || audioOnly)
            return;
        const onPlay = () => a.play().catch(() => { });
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
    SP_REACT.useEffect(() => {
        if (audioRef.current)
            audioRef.current.volume = volume;
    }, [volume]);
    const play = async (item, audio) => {
        pipStore.set({ progressBase: { t: 0, at: Date.now() } });
        setTab("home");
        setHideList(true);
        setTimeout(() => setHideList(false), 1200);
        if (results.length === 0)
            loadFeed("recommended");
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
        }
        else {
            setVideoUrl(vUrl);
            setAudioUrl(aUrl);
            setStatus("");
        }
    };
    const stop = () => {
        playerControl("stop").catch(() => { });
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
        playerControl(next ? "pause" : "resume").catch(() => { });
    };
    const toggleMode = async (audio) => {
        setAudioOnly(audio);
        setSetting("mode", audio ? "audio" : "video").catch(() => { });
        if (nowPlaying)
            play(nowPlaying, audio);
    };
    const doImport = async (browser, label) => {
        setStatus(`Importing ${label} login... (trying profile + keyring combinations, may take a minute)`);
        const r = await importCookies(browser);
        setLoggedIn(r.ok);
        if (r.ok)
            setBrowserName(browser);
        setStatus(r.ok
            ? `Logged in via ${label}. Your feed is ready.`
            : `Failed: ${(r.error ?? "").split("\n")[0].slice(0, 220)}\nMake sure you are logged in to YouTube in ${label} (Desktop Mode), close ${label} completely, then try again.`);
        if (r.ok) {
            loadFeed("recommended");
            getAccountInfo()
                .then((info) => {
                if (info)
                    setAccountInfo(info);
            })
                .catch(() => { });
        }
    };
    const tabBtn = (id, label) => (SP_JSX.jsx(DFL.Focusable, { onActivate: () => switchTab(id), onClick: () => switchTab(id), onFocus: (e) => {
            setFocusedTab(id);
            switchTab(id);
            const el = e?.currentTarget;
            if (el) {
                el.scrollIntoView({ block: "start" });
                let p = el.parentElement;
                while (p) {
                    if (p.scrollTop > 0)
                        p.scrollTop = 0;
                    p = p.parentElement;
                }
            }
        }, onBlur: () => setFocusedTab(null), style: {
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
        }, children: label }, id));
    const playing = pip.visible || !!videoUrl || !!audioUrl;
    return (SP_JSX.jsxs(DFL.Focusable, { "flow-children": "column", children: [SP_JSX.jsxs(DFL.PanelSection, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "6px", width: "100%" }, children: [tabBtn("home", "Home"), tabBtn("search", "Search"), tabBtn("settings", "Settings"), tabBtn("account", loggedIn ? "Account ✓" : "Account")] }) }), tab === "settings" && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Floating window over game", description: "Keeps playing after you close Quick Access", checked: pip.floating, onChange: (v) => {
                                        pipStore.set({ floating: v });
                                        setSetting("floating", v).catch(() => { });
                                        if (!v)
                                            stop();
                                    } }) }), pip.floating && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Window size", value: pip.size, min: 0.22, max: 0.65, step: 0.02, showValue: false, onChange: (v) => {
                                                pipStore.set({ size: v });
                                                setSetting("pip_size", v).catch(() => { });
                                            } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: () => {
                                                const i = POSITIONS.indexOf(pip.position);
                                                const next = POSITIONS[(i + 1) % POSITIONS.length];
                                                pipStore.set({ position: next, customX: null, customY: null });
                                                setSetting("pip_position", next).catch(() => { });
                                            }, children: ["Position: ", POSITION_LABELS[pip.position]] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Drag the floating window by its top bar to move it, and drag its bottom-right corner to resize it." }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Audio only", description: "Off for video, on for listening only", checked: audioOnly, onChange: toggleMode }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: () => {
                                        const opts = ["360", "480", "720"];
                                        const next = opts[(opts.indexOf(quality) + 1) % opts.length];
                                        setQuality(next);
                                        setSetting("quality", next).catch(() => { });
                                        setSetting("quality_chosen", true).catch(() => { });
                                        setStatus(`Quality set to ${next}p (applies to the next video). Lower = smoother in the floating window.`);
                                    }, children: ["Video quality: ", quality, "p"] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: () => {
                                        const opts = [5, 10, 15, 30];
                                        const next = opts[(opts.indexOf(seekStep) + 1) % opts.length];
                                        setSeekStep(next);
                                        setSetting("seek_step", next).catch(() => { });
                                        setStatus(`Seek step: ${next} seconds.`);
                                    }, children: ["Seek step: ", seekStep, "s"] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Volume", value: Math.round(volume * 100), min: 0, max: 100, step: 5, showValue: true, onChange: (v) => {
                                        const vol = v / 100;
                                        setVolume(vol);
                                        setSetting("volume", vol).catch(() => { });
                                        playerControl("volume", vol).catch(() => { });
                                    } }) })] })), status && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85, whiteSpace: "pre-wrap" }, children: status }) }))] }), playing && tab === "settings" && (SP_JSX.jsxs(DFL.PanelSection, { title: audioOnly ? "Now playing (audio)" : "Now playing", children: [!pip.floating && nowPlaying && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { width: "100%" }, children: audioOnly ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("img", { src: nowPlaying.thumbnail, style: { width: "100%", borderRadius: "8px" } }), SP_JSX.jsx("audio", { ref: audioRef, src: audioUrl, controls: true, autoPlay: true, style: { width: "100%" } })] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("video", { ref: videoRef, src: videoUrl, controls: true, autoPlay: true, muted: !!audioUrl, style: { width: "100%", display: "block", borderRadius: "8px" } }), audioUrl && SP_JSX.jsx("audio", { ref: audioRef, src: audioUrl, autoPlay: true })] })) }) })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: pip.title || nowPlaying?.title }) }), pip.floating && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: togglePause, children: pip.paused ? "Resume" : "Pause" }) })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: stop, children: "Stop" }) })] })), tab === "search" && (SP_JSX.jsxs(DFL.PanelSection, { title: "Search", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.TextField, { label: "Search YouTube", value: query, onChange: (e) => setQuery(e.target.value) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: async () => {
                                if (!query.trim())
                                    return;
                                setStatus("Searching...");
                                const res = await search(query.trim());
                                setResults(res.results ?? []);
                                pipStore.set({ queue: res.results ?? [] });
                                pipStore.set({ queue: res.results ?? [] });
                                setStatus(res.error ? "Error: " + res.error : "");
                            }, children: "Search" }) })] })), tab === "account" && (SP_JSX.jsxs(DFL.PanelSection, { title: "Account", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.7 }, children: "DeckyTube V1" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "13px", lineHeight: 1.6 }, children: loggedIn
                                ? `Logged in via ${browserName || "browser"}. Home comes from your account.`
                                : "Log in to YouTube in Firefox on the device (Desktop Mode), close Firefox, then come back and import the session. DeckyTube only uses it to load your feed — it never asks for your password." }) }), [["firefox", "Firefox"]].map(([browser, label]) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: () => doImport(browser, label), children: ["Login by ", label] }) }, browser)))] })), tab === "home" && playing && nowPlaying && (SP_JSX.jsx("div", { id: "yt-now-playing", children: SP_JSX.jsxs(DFL.PanelSection, { title: "Now playing", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { display: "flex", gap: "8px", alignItems: "center", width: "100%" }, children: [SP_JSX.jsx("img", { src: nowPlaying.thumbnail, style: { width: "90px", borderRadius: "6px" } }), SP_JSX.jsx("div", { style: { fontSize: "12px", lineHeight: 1.35 }, children: nowPlaying.title })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: `${fmtDuration(displayT)} / ${fmtDuration(progress.d || nowPlaying.duration || 0)}`, value: Math.min(displayT, progress.d || nowPlaying.duration || 0), min: 0, max: Math.max(1, progress.d || nowPlaying.duration || 1), step: 1, showValue: false, onChange: (v) => {
                                    pipStore.set({
                                        progressBase: { t: v, at: Date.now() },
                                    });
                                    setProgress((p) => ({ ...p, t: v }));
                                    playerControl("seek_to", v).catch(() => { });
                                } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "4px", width: "100%" }, children: [
                                    [
                                        "⏮",
                                        () => {
                                            const q = pipStore.get().queue.length
                                                ? pipStore.get().queue
                                                : results;
                                            const i = q.findIndex((r) => r.id === nowPlaying.id);
                                            if (q[i - 1])
                                                play(q[i - 1], audioOnly);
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
                                            playerControl("seek_back").catch(() => { });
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
                                            playerControl("seek_forward").catch(() => { });
                                        },
                                    ],
                                    [
                                        "⏭",
                                        () => {
                                            const q = pipStore.get().queue.length
                                                ? pipStore.get().queue
                                                : results;
                                            const i = q.findIndex((r) => r.id === nowPlaying.id);
                                            if (q[i + 1])
                                                play(q[i + 1], audioOnly);
                                        },
                                    ],
                                    ["✖", stop],
                                ].map(([label, onClick]) => (SP_JSX.jsx(DFL.DialogButton, { onClick: onClick, style: {
                                        flex: 1,
                                        minWidth: 0,
                                        padding: "10px 2px",
                                        fontSize: "15px",
                                    }, children: label }, label))) }) })] }) })), (tab === "home" || tab === "search") && !hideList && (SP_JSX.jsxs(DFL.PanelSection, { title: tab === "search" ? "Results" : "Recommended for you", children: [tab === "home" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => loadFeed("recommended"), children: "\u27F3 Refresh" }) })), results.map((item) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { width: "100%" }, children: [SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setPendingVideo(pendingVideo?.id === item.id ? null : item), children: SP_JSX.jsxs("div", { style: { display: "flex", gap: "8px", alignItems: "center" }, children: [SP_JSX.jsx("img", { src: item.thumbnail, style: { width: "110px", borderRadius: "6px" } }), SP_JSX.jsxs("div", { style: { textAlign: "left" }, children: [SP_JSX.jsx("div", { style: { fontSize: "13px", lineHeight: 1.35 }, children: item.title }), SP_JSX.jsxs("div", { style: { fontSize: "11px", opacity: 0.7 }, children: [item.channel, " ", fmtDuration(item.duration)] })] })] }) }), pendingVideo?.id === item.id && (SP_JSX.jsxs("div", { style: { width: "100%", marginTop: "6px" }, children: [SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => {
                                                setPendingVideo(null);
                                                setAudioOnly(false);
                                                play(item, false);
                                            }, children: "\u25B6 Video" }), SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => {
                                                setPendingVideo(null);
                                                setAudioOnly(true);
                                                play(item, true);
                                            }, children: "\uD83C\uDFA7 Audio" })] }))] }) }, item.id)))] }))] }));
}
var index = definePlugin(() => {
    // Global component: lives outside Quick Access, so the floating
    // window (and playback) survives closing the panel.
    routerHook.addGlobalComponent("YouTubeOverlayPip", PipGlobal);
    return {
        name: "DeckyTube",
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "DeckyTube" }),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(FaYoutube, {}),
        onDismount() {
            routerHook.removeGlobalComponent("YouTubeOverlayPip");
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
