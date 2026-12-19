import {
  ComedyDirector,
  requestedComicScene,
  type ComicScene,
} from "./lib/comedy";
import { isComicScene } from "./lib/authored-scenes";
import { publicSettings } from "./lib/saved-settings";
import { useEffect, useRef, useState } from "react";
import { CompanionScene } from "./components/CompanionScene";
import TokenDialog from "./components/TokenDialog";
import type { CompanionAction, CompanionSnapshot } from "./lib/companion";
import Settings from "./components/Settings";
import type { SettingsData } from "./components/Settings";
import { characters } from "./lib/characters";
import type {
  Character,
  Intensity,
  Message,
  Mood,
  Reply,
} from "./lib/characters";
import { DEFAULT_MODEL, ChatError, requestReply } from "./lib/chat";
import { useDesktopWindow } from "./lib/desktop";
import {
  chooseAside,
  isApology,
  requestsGentle,
  nextIrritation,
} from "./lib/behavior";

import { useFreeModels } from "./lib/useFreeModels";
import { useSpeech } from "./lib/useSpeech";
import type { RouterId } from "./lib/routers";
import {
  defaultPreferences,
  defaultVoiceMap,
  defaultCloudVoices,
  isQuietTime,
} from "./lib/preferences";

const localVoiceAvailable = Boolean(window.clippyDesktop?.synthesizeLocalVoice);
const time = () =>
  new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
const messageId = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (value) =>
    value.toString(16),
  ).join("-");
const welcome = (character: Character): Message => ({
  id: messageId(),
  role: "assistant",
  content: character.intro,
  time: time(),
});
export default function App() {
  const modelCatalog = useFreeModels();
  const comedy = useRef(new ComedyDirector());
  const [character, setCharacter] = useState(characters[0]);
  const [messages, setMessages] = useState<Message[]>(() => [
    welcome(characters[0]),
  ]);

  const [phase, setPhase] = useState<Mood>("idle");
  const [bubble, setBubble] = useState(characters[0].quip);
  const lastReplyText = useRef(characters[0].quip);
  const [intensity, setIntensity] = useState<Intensity>("wild");
  const [sound, setSound] = useState(localVoiceAvailable);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [settings, setSettings] = useState<SettingsData>({
    character: "clippy",
    router: "openrouter",
    teamorouterPaidAcknowledged: false,
    groqFreeTierAcknowledged: false,
    freeLLMAPIUseAcknowledged: false,
    freellmapiInstance: "desktop",
    intensity: "wild",
    sound: localVoiceAvailable,
    widget: false,
    clickThrough: false,
    speechMotion: false,
    authoredClippy: true,
    key: "",
    model: DEFAULT_MODEL,
    autoFallback: true,
    voice: "",
    rate: 1.25,
    ttsProvider: localVoiceAvailable ? "local" : "system",
    ttsKey: "",
    systemVoices: { ...defaultVoiceMap },
    cloudVoices: { ...defaultCloudVoices },
    companion: { ...defaultPreferences },
  });
  const [routerKeys, setRouterKeys] = useState<Record<RouterId, string>>({
    openrouter: "",
    groq: "",
    teamorouter: "",
    freellmapi: "",
  });
  const routerKeysRef = useRef(routerKeys);
  const [keyLoaded, setKeyLoaded] = useState(
    !window.clippyDesktop?.loadSavedKey,
  );
  useEffect(() => {
    let active = true;
    const bridge = window.clippyDesktop;
    if (!bridge?.loadSavedKey) return;
    void Promise.all(
      (["openrouter", "groq", "teamorouter", "freellmapi"] as const).map(async (router) =>
        [router, await bridge.loadSavedKey!(router)] as const,
      ),
    )
      .then((entries) => {
        if (!active) return;
        const keys = { openrouter: "", groq: "", teamorouter: "", freellmapi: "" };
        for (const [router, result] of entries) {
          keys[router] = result.key;
          if (result.warning) setToast(result.warning);
        }
        routerKeysRef.current = keys;
        setRouterKeys(keys);
        setSettings((current) => ({ ...current, key: keys[current.router] }));
      })
      .catch(() => {
        if (active) setToast("Не удалось загрузить сохранённые ключи.");
      })
      .finally(() => {
        if (active) setKeyLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const [preferencesLoaded, setPreferencesLoaded] = useState(
    !window.clippyDesktop?.loadSettings,
  );
  useEffect(() => {
    let active = true;
    const bridge = window.clippyDesktop;
    if (!bridge?.loadSettings) return;
    void bridge
      .loadSettings()
      .then(({ settings: saved, warning }) => {
        if (!active) return;
        setSettings((current) => ({
          ...current,
          ...saved,
          ttsProvider:
            saved.ttsProvider === "local" && !localVoiceAvailable
              ? "system"
              : saved.ttsProvider || current.ttsProvider,
          systemVoices: { ...current.systemVoices, ...saved.systemVoices },
          companion: { ...current.companion, ...saved.companion },
        }));
        const next = characters.find((c) => c.id === saved.character);
        if (next) {
          setCharacter(next);
          setMessages([welcome(next)]);
          lastReplyText.current = next.quip;
          setBubble(next.quip);
        }
        if (saved.intensity) {
          intensityRef.current = saved.intensity;
          setIntensity(saved.intensity);
        }
        if (typeof saved.sound === "boolean") setSound(saved.sound);
        if (warning) setToast(warning);
      })
      .catch(() => {
        if (active) setToast("Не удалось загрузить настройки.");
      })
      .finally(() => {
        if (active) setPreferencesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!keyLoaded || !preferencesLoaded) return;
    setSettings((current) => {
      const key = routerKeys[current.router] || "";
      return current.key === key ? current : { ...current, key };
    });
  }, [keyLoaded, preferencesLoaded, routerKeys]);
  function persistKey(key: string, router: RouterId = settings.router) {
    const next = { ...routerKeysRef.current, [router]: key };
    routerKeysRef.current = next;
    setRouterKeys(next);
    void window.clippyDesktop
      ?.saveKey?.(key, router)
      .catch((error) =>
        setToast(
          error instanceof Error ? error.message : "Ключ не удалось сохранить.",
        ),
      );
  }
  const [animation, setAnimation] = useState<{
    name: string;
    serial: number;
    startedAt?: number;
  } | null>(null);
  useEffect(() => {
    if (!animation) return;
    const serial = animation.serial;
    const timer = setTimeout(
      () =>
        setAnimation((current) =>
          current?.serial === serial ? null : current,
        ),
      7000,
    );
    return () => clearTimeout(timer);
  }, [animation?.serial]);
  const animationSerial = useRef(0),
    lastDeparture = useRef(0);
  const [sendResult, setSendResult] = useState<{
    sequence: number;
    success: boolean;
    text?: string;
  }>({ sequence: 0, success: false });
  const [modal, setModal] = useState<"settings" | null>(null);
  const resumeWidget = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const desktop = useDesktopWindow(setToast);
  // A tray command must not hide mandatory key onboarding behind a keyless widget.
  useEffect(() => {
    if (desktop.state.companion && !settings.key.trim())
      desktop.setCompanion(false);
  }, [desktop.state.companion, settings.key]);
  const speech = useSpeech(setToast);
  const [voiceState, setVoiceState] = useState<
    import("./lib/desktop").LocalVoiceState | null
  >(null);
  useEffect(() => {
    const bridge = window.clippyDesktop;
    if (!bridge?.localVoiceState) return;
    let active = true;
    const update = (value: import("./lib/desktop").LocalVoiceState) => {
      if (active) setVoiceState(value);
    };
    const off = bridge.onLocalVoiceState?.(update);
    void bridge
      .localVoiceState()
      .then(update)
      .catch(() => {});
    return () => {
      active = false;
      off?.();
    };
  }, []);
  const [, setIrritation] = useState(0);
  const irritationRef = useRef(0);
  const threads = useRef<
    Partial<
      Record<Character["id"], { messages: Message[]; irritation: number }>
    >
  >({});
  const quiet = isQuietTime(settings.companion);
  const [awayUntil, setAwayUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const [floating, setFloating] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [, setClock] = useState(time());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const request = useRef<AbortController | null>(null);
  const requestId = useRef(0);
  const awayRef = useRef(0);
  const speechSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  function minimizeWindow() {
    if (desktop.native) desktop.minimize();
    else setMinimized(true);
  }
  function maximizeWindow() {
    if (desktop.native) desktop.toggleMaximize();
    else {
      setMaximized(!maximized);
    }
  }
  function closeWindow() {
    stopSpeech();
    if (desktop.native) desktop.close();
    else {
      setMinimized(true);
      setToast("Окно скрыто. Нажми «Вернуть окно».");
    }
  }

  const intensityRef = useRef(intensity);
  function persistBehavior(
    patch: Partial<Pick<SettingsData, "intensity" | "sound" | "character">>,
  ) {
    const value = {
      ...settings,
      character: character.id,
      intensity,
      sound,
      ...patch,
    };
    setSettings(value);
    void window.clippyDesktop
      ?.saveSettings?.(publicSettings(value))
      .catch(() => setToast("Не удалось сохранить настройки поведения."));
  }
  function changeIntensity(value: Intensity, persist = true) {
    if (persist) persistBehavior({ intensity: value });
    intensityRef.current = value;
    setIntensity(value);
    if (value === "soft") {
      clearTimers();
      setPhase(awayRef.current > Date.now() ? "away" : "idle");
    }
  }
  function clearTimers() {
    setAnimation(null);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  function later(callback: () => void, delay: number) {
    timers.current.push(setTimeout(callback, delay));
  }
  function setAway(value: number) {
    awayRef.current = value;
    setAwayUntil(value);
  }
  function stopSpeech() {
    speech.stop();
  }
  function updateIrritation(value: number) {
    irritationRef.current = Math.max(0, Math.min(100, value));
    setIrritation(irritationRef.current);
  }
  function cancelRequest() {
    requestId.current++;
    request.current?.abort();
    request.current = null;
    setPending(false);
  }
  function stopReply() {
    if (!request.current) return;
    cancelRequest();
    clearTimers();
    setError("");
    setPhase(awayRef.current > Date.now() ? "away" : "idle");
    setBubble("Ответ остановлен. Можешь написать другое сообщение.");
    setToast("Запрос отменён. Сообщение осталось в истории.");
  }
  function goHome() {
    clearTimers();
    if (awayRef.current) updateIrritation(irritationRef.current - 25);
    setAway(0);
    setSeconds(0);
    setPhase("idle");
    setAnimation({
      name: character.id === "clippy" ? "GetAttention" : "Show",
      serial: ++animationSerial.current,
    });
  }
  function speak(content: string, ready?: () => void) {
    if (
      !sound ||
      isQuietTime(settings.companion) ||
      (settings.ttsProvider === "local" && voiceState?.phase !== "ready")
    ) {
      ready?.();
      return;
    }
    const voice =
      settings.ttsProvider === "system"
        ? settings.systemVoices[character.id] || settings.voice
        : settings.cloudVoices[character.id];
    speech.enqueue(
      content,
      {
        provider: settings.ttsProvider,
        key: settings.ttsKey,
        voice,
        rate: settings.rate,
        character: character.id,
      },
      ready,
    );
  }
  function applyReply(incoming: Reply, forgiven = false, comic?: ComicScene) {
    const reply =
      (intensityRef.current === "soft" || !settings.companion.allowRude) &&
      incoming.mood === "rude"
        ? { ...incoming, mood: "speaking" as const }
        : incoming;
    clearTimers();
    lastReplyText.current = reply.text;
    const playComic =
      Boolean(comic) &&
      character.id === "clippy" &&
      settings.authoredClippy;
    // A short authored gag must not wait for TTS initialization/playback: on a
    // cold local voice that can take several seconds, longer than the scene.
    if (playComic) {
      setBubble(reply.text);
      setAnimation({
        name: comic!,
        serial: ++animationSerial.current,
        startedAt: Date.now(),
      });
    }
    speak(reply.text, () => setBubble(reply.text));
    if (forgiven) setAway(0);
    if (
      reply.leaveSeconds > 0 &&
      !forgiven &&
      Date.now() - lastDeparture.current > 120000
    ) {
      lastDeparture.current = Date.now();
      setPhase("offended");
      setAway(Date.now() + reply.leaveSeconds * 1000);
      setSeconds(reply.leaveSeconds);
      later(() => setPhase("away"), 1800);
    } else if (awayRef.current > Date.now()) {
      setPhase(reply.mood === "rude" ? "rude" : "peeking");
      later(() => setPhase("away"), 4500);
    } else {
      setPhase(reply.mood === "idle" ? "speaking" : reply.mood);
      later(
        () => setPhase("idle"),
        Math.min(9000, Math.max(3500, reply.text.length * 40)),
      );
    }
  }
  function newChat(
    next = character,
    remember = settings.companion.rememberSession,
  ) {
    cancelRequest();
    stopSpeech();
    clearTimers();
    setAway(0);
    setSeconds(0);
    if (remember && next.id !== character.id) {
      threads.current[character.id] = {
        messages: [...messages],
        irritation: irritationRef.current,
      };
      const remembered = threads.current[next.id];
      setMessages(remembered?.messages || [welcome(next)]);
      updateIrritation(remembered?.irritation || 0);
    } else {
      delete threads.current[next.id];
      setMessages([welcome(next)]);
      updateIrritation(0);
    }
    setCharacter(next);

    setError("");
    setPhase("idle");
    lastReplyText.current = next.quip;
    setBubble(next.quip);
  }
  async function send(provided?: string) {
    if (!preferencesLoaded || !keyLoaded) return;
    if (!settings.key.trim()) {
      setModal(null);
      setMinimized(false);
      return;
    }
    const previousBubble = lastReplyText.current;
    const content = (provided ?? "").trim();
    if (!content || pending || request.current || content.length > 2000) return;
    const gentle = requestsGentle(content);
    const effectiveIntensity = gentle ? "soft" : intensityRef.current;
    if (gentle) changeIntensity("soft");
    updateIrritation(nextIrritation(irritationRef.current, content));

    setError("");
    setPending(true);
    stopSpeech();
    clearTimers();
    const userMessageId = messageId();
    const history = [
      ...messages,
      { id: userMessageId, role: "user" as const, content, time: time() },
    ].slice(-100);
    setMessages(history);
    setPhase(awayRef.current > Date.now() ? "peeking" : "thinking");
    setBubble(
      awayRef.current > Date.now()
        ? "Я ушёл, но я всё слышу…"
        : "Секунду. Подбираю слова. Приличные закончились.",
    );
    const id = ++requestId.current;
    const controller = new AbortController();
    request.current = controller;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      let reply: Reply;
      let comic: ComicScene | undefined;
      const requested = requestedComicScene(content);
      const comedyContext = {
        character: character.id,
        intensity: effectiveIntensity,
        allowRude: settings.companion.allowRude,
        backgroundQuips: settings.companion.backgroundQuips && !quiet,
        away: awayRef.current > Date.now(),
      };
      if (gentle) {
        reply = {
          text: "Понял. Без подколов, мата и жестов. Переключился в мягкий режим.",
          mood: "speaking",
          leaveSeconds: 0,
        };
      } else if (requested) {
        const beat = comedy.current.explicit(
          requested,
          comedyContext,
          Date.now(),
        );
        comic = beat?.scene;
        reply = {
          text:
            beat?.text ||
            "Сценки с угрозами выключены в мягком режиме, при запрете грубых реакций или во время отсутствия.",
          mood: "speaking",
          leaveSeconds: 0,
        };
      } else {
        timeout = setTimeout(() => controller.abort("timeout"), 65000);
        reply = await requestReply({
          ...settings,
          character,
          intensity: effectiveIntensity,
          irritation: irritationRef.current,
          allowRude: settings.companion.allowRude,
          history,
          signal: controller.signal,
          away: awayRef.current > Date.now(),
          models: modelCatalog.models,
          onAttempt: () => {},
        });
      }
      if (id !== requestId.current) return;
      if (
        !gentle &&
        !requested &&
        !isApology(content) &&
        reply.leaveSeconds === 0 &&
        !/винд|windows|бутафор/i.test(reply.text)
      ) {
        const beat = comedy.current.afterReply(
          comedyContext,
          Date.now(),
          reply.text.length,
        );
        if (beat) {
          comic = beat.scene;
          reply = { ...reply, text: `${beat.text}\n\n${reply.text}` };
        }
      }
      setMessages((current) =>
        [
          ...current,
          {
            id: messageId(),
            role: "assistant" as const,
            content: reply.text,
            time: time(),
          },
        ].slice(-100),
      );
      applyReply(reply, isApology(content) || gentle, comic);
      setSendResult({ sequence: id, success: true });
    } catch (cause) {
      if (id !== requestId.current) return;
      setSendResult({ sequence: id, success: false, text: content });
      setMessages((current) =>
        current.filter((message) => message.id !== userMessageId),
      );
      if (cause instanceof ChatError && cause.status === 401) {
        persistKey("", settings.router);
        setSettings((current) => ({ ...current, key: "" }));
        setFloating(false);
        if (desktop.native) desktop.setCompanion(false);
      }
      setError(
        controller.signal.aborted
          ? "Ответ задержался. Попробуй ещё раз."
          : cause instanceof TypeError
            ? `Не удалось связаться с ${settings.router === "teamorouter" ? "TeamoRouter" : settings.router === "groq" ? "Groq" : settings.router === "freellmapi" ? "FreeLLMAPI" : "OpenRouter"}. Проверь интернет и доступность сервиса.`
            : cause instanceof Error
              ? cause.message
              : "Не удалось получить ответ.",
      );
      setPhase(awayRef.current > Date.now() ? "away" : "idle");
      setBubble(previousBubble);
    } finally {
      clearTimeout(timeout);
      if (id === requestId.current) {
        setPending(false);
        request.current = null;
      }
    }
  }
  useEffect(() => {
    const timer = setInterval(() => setClock(time()), 1000);
    return () => {
      clearInterval(timer);
      timers.current.forEach(clearTimeout);
      request.current?.abort();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    if (!speechSupported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [speechSupported]);
  useEffect(() => {
    if (!awayUntil) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((awayUntil - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) goHome();
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
    // The departure timer owns its lifecycle; other state must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awayUntil]);
  // While cooling down he may peek out on his own, but never interrupt a request.
  useEffect(() => {
    if (
      !awayUntil ||
      phase !== "away" ||
      pending ||
      speech.busy ||
      modal ||
      bubble.length > 250 ||
      quiet ||
      !settings.companion.backgroundQuips
    )
      return;
    const delay = 5500 + Math.random() * 2500;
    if (awayUntil - Date.now() < delay + 3000) return;
    const timer = setTimeout(() => {
      // A suspended OS window may deliver this timeout after the cooldown ended.
      if (awayRef.current <= Date.now()) return;
      const aside = chooseAside(character.id, intensityRef.current);
      clearTimers();
      setBubble(aside.text);
      setPhase(aside.rude && settings.companion.allowRude ? "rude" : "peeking");
      speak(aside.text);
      later(
        () => setPhase(awayRef.current > Date.now() ? "away" : "idle"),
        4000,
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [
    awayUntil,
    phase,
    pending,
    character.id,
    intensity,
    sound,
    settings.voice,
    settings.rate,
    settings.companion,
    quiet,
    speech.busy,
    modal,
    bubble,
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (quiet) speech.stop();
  }, [quiet]);
  useEffect(() => {
    const timer = setInterval(
      () => updateIrritation(irritationRef.current - 2),
      30000,
    );
    return () => clearInterval(timer);
  }, []);
  function toggleSound() {
    if (!speechSupported && settings.ttsProvider === "system") {
      setToast(
        "Этот браузер не поддерживает системную озвучку. Попробуй Chrome или Edge.",
      );
      return;
    }
    setSound(!sound);
    persistBehavior({ sound: !sound });
    if (sound) stopSpeech();
    else
      setToast(
        quiet
          ? "Озвучка включена, но сейчас тихие часы. Реплики останутся без звука."
          : settings.ttsProvider === "openai"
            ? "AI-озвучка включена. Следующий ответ вызовет платный запрос OpenAI TTS."
            : "Озвучка включена. Следующий ответ прозвучит системным голосом.",
      );
  }
  const animationMood =
    speech.speaking && (phase === "idle" || phase === "speaking")
      ? "speaking"
      : sound && !speech.speaking && phase === "speaking"
        ? "idle"
        : phase;
  const spokenRange = speech.progress?.text === bubble ? speech.progress : null;
  const companionSnapshot: CompanionSnapshot = {
    character: character.id,
    clickThrough: settings.clickThrough,
    authoredClippy: settings.authoredClippy,
    sendResult,
    animation,
    autonomous:
      settings.companion.backgroundQuips &&
      !pending &&
      !speech.busy &&
      !quiet &&
      !modal,
    phase,
    animationMood,
    bubble,
    highlight: spokenRange
      ? { start: spokenRange.start, end: spokenRange.end }
      : null,
    error: "",
    hasDiagnostic: Boolean(error || toast || voiceState?.error),
    notice: "",
    pending,
    sound,
    speechBusy: speech.busy,
    speaking: speech.speaking,
    quiet,
    away: Boolean(awayUntil),
    seconds,
  };
  async function companionAction(action: CompanionAction): Promise<boolean> {
    if (action.type === "settings" || action.type === "settings-widget") {
      resumeWidget.current = action.type === "settings-widget";
      setFloating(false);
      setModal("settings");
      return true;
    }
    if (action.type === "minimize") {
      minimizeWindow();
      return true;
    }
    if (action.type === "maximize") {
      maximizeWindow();
      return true;
    }
    if (action.type === "close") {
      closeWindow();
      return true;
    }
    if (action.type === "restore") {
      setFloating(false);
      setMinimized(false);
      return true;
    }
    if (action.type === "stop-speech") {
      stopSpeech();
      return true;
    }
    if (action.type === "cancel-reply") {
      stopReply();
      return true;
    }
    if (action.type === "select-character") {
      const next = characters.find((item) => item.id === action.character);
      if (!next) return false;
      if (next.id !== character.id) {
        newChat(next);
        persistBehavior({ character: next.id });
      }
      return true;
    }
    if (action.type === "toggle-sound") {
      toggleSound();
      return true;
    }
    if (action.type === "return") {
      goHome();
      return true;
    }
    if (action.type === "send") {
      if (pending || request.current || !settings.key.trim()) return false;
      void send(action.text);
      return true;
    }
    return false;
  }
  const companionActionRef = useRef(companionAction);
  companionActionRef.current = companionAction;
  useEffect(() => {
    if (!desktop.native || !window.clippyDesktop?.onCompanionAction) return;
    return window.clippyDesktop.onCompanionAction((action) => {
      void companionActionRef.current(action);
    });
  }, [desktop.native]);
  useEffect(() => {
    if (desktop.native)
      window.clippyDesktop?.publishCompanion?.(companionSnapshot);
  }, [
    desktop.native,
    character.id,
    phase,
    animationMood,
    bubble,
    error,
    toast,
    pending,
    sound,
    quiet,
    awayUntil,
    seconds,
    settings.clickThrough,
    settings.authoredClippy,
    speech.progress,
    speech.busy,
    speech.speaking,
    voiceState,
    settings.ttsProvider,
    sendResult,
    animation,
    modal,
    settings.companion.backgroundQuips,
  ]);

  async function saveSettings(value: SettingsData) {
    await window.clippyDesktop?.saveSettings?.(publicSettings(value));
    if (value.key !== routerKeysRef.current[value.router])
      await window.clippyDesktop?.saveKey?.(value.key, value.router);
    const nextKeys = { ...routerKeysRef.current, [value.router]: value.key };
    routerKeysRef.current = nextKeys;
    setRouterKeys(nextKeys);
    cancelRequest();
    stopSpeech();
    clearTimers();
    speech.clearCache();
    const next = characters.find((item) => item.id === value.character)!;
    if (next.id !== character.id)
      newChat(next, value.companion.rememberSession);
    if (!value.companion.rememberSession) threads.current = {};
    setSettings(value);
    changeIntensity(value.intensity, false);
    setSound(value.sound);
    setPhase(awayRef.current > Date.now() ? "away" : "idle");
    setError("");
    resumeWidget.current = Boolean(value.widget && value.key.trim());
  }
  function closeSettings() {
    setModal(null);
    if (resumeWidget.current) {
      if (desktop.native) desktop.setCompanion(true);
      else setFloating(true);
    }
  }

  return (
    <main
      className={`nt-desktop ${desktop.native ? "nt-native" : ""} ${floating ? "nt-widget-preview" : ""}`}
    >
      {minimized && !desktop.native ? (
        <button
          className="nt-button nt-restore"
          onClick={() => setMinimized(false)}
        >
          Вернуть окно
        </button>
      ) : (
        <div
          className={`nt-shell ${maximized ? "nt-maximized" : ""} ${floating ? "nt-widget" : ""}`}
        >
          <CompanionScene
            snapshot={companionSnapshot}
            onAction={companionAction}
            widget={floating}
            native={desktop.native}
            inactive={desktop.native && !desktop.state.focused}
          />
        </div>
      )}
      {keyLoaded && preferencesLoaded && !minimized && !settings.key.trim() ? (
        <TokenDialog
          router={settings.router}
          onSave={(key) => {
            setSettings((current) => ({ ...current, key }));
            persistKey(key, settings.router);
            setError("");
          }}
          onClose={closeWindow}
        />
      ) : (
        modal === "settings" && (
          <Settings
            settings={{
              ...settings,
              character: character.id,
              intensity,
              sound,
              widget: resumeWidget.current,
            }}
            voices={voices}
            localVoiceState={voiceState}
            routerKeys={routerKeys}
            modelCatalog={modelCatalog}
            diagnostic={[error, toast, voiceState?.error]
              .filter(Boolean)
              .join("\n")}
            onPreview={(name) => {
              closeSettings();
              if (isComicScene(name)) {
                const beat = comedy.current.explicit(
                  name,
                  {
                    character: character.id,
                    intensity: intensityRef.current,
                    allowRude: settings.companion.allowRude,
                    backgroundQuips: settings.companion.backgroundQuips,
                    away: awayRef.current > Date.now(),
                  },
                  Date.now(),
                );
                if (beat)
                  applyReply(
                    { text: beat.text, mood: "speaking", leaveSeconds: 0 },
                    false,
                    beat.scene,
                  );
                else
                  setToast(
                    "Сценки с угрозами отключены текущим режимом поведения.",
                  );
              } else setAnimation({ name, serial: ++animationSerial.current });
            }}
            onSave={saveSettings}
            onClose={closeSettings}
          />
        )
      )}
    </main>
  );
}
