import { useEffect, useState } from "react";
import { useScenarioStore } from "../stores/scenarioStore";
import { savePrototype, resetPrototype } from "./localApi";
import { saveJsonFile } from "../utils/download";
import "./prototype.css";

export default function PrototypeEditor() {
  const scenario = useScenarioStore((s) => s.scenario);
  const refresh = useScenarioStore((s) => s.refresh);
  const [draft, setDraft] = useState<any>(null);
  const [status, setStatus] = useState("");
  const [dirty, setDirty] = useState(false);
  const [json, setJson] = useState(false);
  const [raw, setRaw] = useState("");
  useEffect(() => {
    setDraft(structuredClone(scenario));
    setRaw(JSON.stringify(scenario, null, 2));
    setDirty(false);
  }, [scenario]);
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  if (!draft) return null;
  const change = (next: any) => {
    setDraft(next);
    setRaw(JSON.stringify(next, null, 2));
    setDirty(true);
    setStatus("Unsaved changes");
  };
  const update = (index: number, patch: any) =>
    change({
      ...draft,
      messages: draft.messages.map((m: any, i: number) =>
        i === index ? { ...m, ...patch } : m,
      ),
    });
  const save = async () => {
    try {
      savePrototype(json ? JSON.parse(raw) : draft);
      await refresh();
      setStatus("Saved in this browser");
      setDirty(false);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };
  const add = (message?: any) => {
    const id =
      Math.max(0, ...draft.messages.map((m: any) => Number(m.id) || 0)) + 1;
    change({
      ...draft,
      messages: [
        ...draft.messages,
        {
          ...(message ?? {
            user: Object.keys(draft.metadata.tokenEnv ?? {})[0] ?? "ashley",
            channel: Object.keys(draft.metadata.channels ?? {})[0] ?? "general",
            text: "New prototype message",
            delay: 0.5,
          }),
          id,
          displayed: false,
        },
      ],
    });
  };
  return (
    <div className="prototype-editor">
      <div className="prototype-toolbar">
        <strong>Prototype editor</strong>
        <span>Changes save to this browser.</span>
        <button
          onClick={() => {
            setJson(!json);
            if (!json) setRaw(JSON.stringify(draft, null, 2));
          }}
        >
          {json ? "Message editor" : "JSON editor"}
        </button>
        <button
          onClick={() =>
            saveJsonFile(
              draft.filename ?? "prototype.json",
              json ? JSON.parse(raw) : draft,
            )
          }
        >
          Export JSON
        </button>
        <label className="prototype-upload">
          Import JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              try {
                const file = e.target.files?.[0];
                if (!file) return;
                const parsed = JSON.parse(await file.text());
                if (!parsed.metadata || !Array.isArray(parsed.messages))
                  throw new Error("Use a scenario with metadata and messages.");
                change(parsed);
              } catch (error) {
                setStatus(String(error));
              }
              e.target.value = "";
            }}
          />
        </label>
        <button className="prototype-primary" onClick={save} disabled={!dirty}>
          Save changes
        </button>
      </div>
      <p role="status" className="prototype-status">
        {status || "Ready to edit. Run actions are simulated locally."}
      </p>
      {json ? (
        <textarea
          aria-label="Scenario JSON"
          className="prototype-json"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setDirty(true);
          }}
        />
      ) : (
        <>
          <label className="prototype-name">
            Demo name
            <input
              value={draft.metadata.name ?? ""}
              onChange={(e) =>
                change({
                  ...draft,
                  metadata: { ...draft.metadata, name: e.target.value },
                })
              }
            />
          </label>
          {draft.messages.map((message: any, index: number) => (
            <article className="prototype-message" key={message.id}>
              <div className="prototype-row">
                <strong>Message {message.id}</strong>
                <label>
                  Actor
                  <input
                    aria-label={`Actor for message ${message.id}`}
                    value={message.user ?? ""}
                    onChange={(e) => update(index, { user: e.target.value })}
                  />
                </label>
                <label>
                  Channel
                  <input
                    aria-label={`Channel for message ${message.id}`}
                    value={message.channel ?? ""}
                    onChange={(e) => update(index, { channel: e.target.value })}
                  />
                </label>
                <label>
                  Delay (s)
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    aria-label={`Delay for message ${message.id}`}
                    value={message.delay ?? 0}
                    onChange={(e) =>
                      update(index, { delay: Number(e.target.value) })
                    }
                  />
                </label>
                <button onClick={() => add(message)}>Duplicate</button>
                <button
                  onClick={() =>
                    change({
                      ...draft,
                      messages: draft.messages.filter(
                        (_: any, i: number) => i !== index,
                      ),
                    })
                  }
                >
                  Remove
                </button>
              </div>
              {message.text != null || !message.type ? (
                <textarea
                  aria-label={`Text for message ${message.id}`}
                  value={message.text ?? ""}
                  onChange={(e) => update(index, { text: e.target.value })}
                />
              ) : (
                <p>
                  {message.type} — edit its full structure in the JSON editor.
                </p>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={!!message.sendAutomatically}
                  onChange={(e) =>
                    update(index, { sendAutomatically: e.target.checked })
                  }
                />{" "}
                Chain to previous
              </label>
            </article>
          ))}
          <button onClick={() => add()}>＋ Add message</button>
        </>
      )}
      <details className="prototype-reset">
        <summary>Restore reference demo</summary>
        <p>
          Replace locally saved content with the original reference scenario.
        </p>
        <button
          onClick={async () => {
            resetPrototype();
            await refresh();
            setStatus("Reference demo restored");
          }}
        >
          Restore original
        </button>
      </details>
    </div>
  );
}
