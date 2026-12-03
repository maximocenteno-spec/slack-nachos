import seed from "./seed.json";
const KEY = "slack-control-panel-v2.prototype.v1";
let state = structuredClone(seed);
let sent: any[] = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
  if (
    saved?.currentConfig?.metadata &&
    Array.isArray(saved.currentConfig.messages)
  )
    state = saved;
} catch {
  /* Start with the reference demo if browser storage cannot be read. */
}
const clone = <T>(value: T): T => structuredClone(value);
const persist = () => localStorage.setItem(KEY, JSON.stringify(state));
const beats = () => state.currentConfig.messages;
const next = () =>
  beats().find(
    (message: any) => !message.displayed && !message.skip && !message.typedLive && !message.disabled && !message.bypassed,
  );
const hasMore = () => !!next();
const result = (message: any) => ({
  success: true,
  id: message?.id,
  user: message?.user,
  channel: message?.channel,
  hasMore: hasMore(),
  autoTrigger: next()?.sendAutomatically === true,
});
const send = (message: any) => {
  if (!message) return { success: true, hasMore: false };
  if (message.disabled) throw new Error("Enable this message in Edit before sending it.");
  message.displayed = true;
  sent.push({
    id: message.id,
    user: message.user,
    text: message.text ?? "",
    channelId: message.channel,
    ts: String(Date.now() / 1000),
  });
  state.sentLogCount = sent.length;
  return result(message);
};
export function savePrototype(scenario: any) {
  if (!scenario?.metadata || !Array.isArray(scenario.messages))
    throw new Error("A scenario needs metadata and a messages array.");
  const ids = new Set();
  for (const message of scenario.messages) {
    if (message.id == null || ids.has(message.id))
      throw new Error("Every message needs a unique ID.");
    ids.add(message.id);
    if (
      message.delay != null &&
      (!Number.isFinite(message.delay) || message.delay < 0)
    )
      throw new Error("Message delay must be a non-negative number.");
  }
  const copy = clone(scenario);
  delete copy.metadata.tokens;
  state.currentConfig = copy;
  state.fileNames[copy.filename ?? state.files[0]] =
    copy.metadata.name ?? "Prototype";
  persist();
}
export function resetPrototype() {
  state = clone(seed);
  sent = [];
  persist();
}
export async function localRequest(path: string, body?: any): Promise<any> {
  switch (path) {
    case "/state":
      return clone({ ...state, sentLogCount: sent.length });
    case "/download-config":
      return clone(state.currentConfig);
    case "/sent-log":
      return { entries: clone(sent) };
    case "/load-config":
      return { success: true, personas: state.personas };
    case "/next":
      await new Promise((r) => setTimeout(r, 250));
      return send(next());
    case "/send-message":
      return send(beats().find((m: any) => m.id === body.id));
    case "/await-status":
      return { armed: false, resolved: true };
    case "/undo": {
      const last = sent.pop();
      const message = beats().find((m: any) => m.id === last?.id);
      if (message) message.displayed = false;
      state.sentLogCount = sent.length;
      return {
        success: true,
        id: last?.id,
        undoneId: last?.id,
        count: sent.length,
      };
    }
    case "/setup": {
      const history = state.currentConfig.history ?? [];
      history.forEach((m: any) => (m.displayed = true));
      return { success: true, count: history.length };
    }
    case "/clean-demo-content":
    case "/reset": {
      const deleted = sent.length;
      sent = [];
      beats().forEach((m: any) => (m.displayed = false));
      if (path === "/reset")
        (state.currentConfig.history ?? []).forEach(
          (m: any) => (m.displayed = false),
        );
      state.sentLogCount = 0;
      return { success: true, deleted, mode: "local-prototype" };
    }
    case "/start-from": {
      const index = beats().findIndex((m: any) => m.id === body.stepId);
      beats().forEach((m: any, i: number) => (m.displayed = i < index));
      sent = [];
      return body.send
        ? send(beats()[index])
        : { success: true, id: body.stepId, hasMore: true };
    }
    default:
      throw new Error("Unsupported prototype operation: " + path);
  }
}
