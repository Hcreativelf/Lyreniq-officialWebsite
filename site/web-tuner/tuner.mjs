const asset = (file) => new URL(file, import.meta.url);
const processing = ["echoCancellation", "noiseSuppression", "autoGainControl"];

export function createTuner({ onFrame, onError, a4 = 440 }) {
  if (typeof onFrame !== "function" || typeof onError !== "function")
    throw new TypeError("Callbacks required");
  if (!Number.isFinite(a4)) throw new RangeError("Invalid A4");
  let current;

  async function stop() {
    const session = current;
    if (!session) return;
    current = undefined;
    session.abort.abort();
    for (const track of session.stream?.getTracks() ?? []) track.stop();
    session.source?.disconnect();
    session.node?.disconnect();
    session.node?.port.close();
    session.worker?.terminate();
    await session.context.close();
  }

  async function start() {
    if (current) throw new Error("Already started");
    if (
      !globalThis.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      !globalThis.AudioWorkletNode ||
      !globalThis.Worker ||
      !globalThis.WebAssembly
    ) {
      throw new Error(
        "Secure context with microphone, AudioWorklet, Worker and WebAssembly required",
      );
    }
    const context = new AudioContext();
    const session = { context, abort: new AbortController() };
    current = session;
    const { signal } = session.abort;
    const failed = (error) => {
      if (current !== session) return;
      void stop();
      onError(error);
    };
    try {
      const [, , response] = await Promise.all([
        context.resume(),
        context.audioWorklet.addModule(asset("capture.mjs")),
        fetch(asset("tuner.wasm"), { mode: "same-origin", signal }),
      ]);
      if (!response.ok) throw new Error("WASM unavailable");
      const bytes = await response.arrayBuffer();
      signal.throwIfAborted();
      const rate = context.sampleRate;
      const worker = new Worker(asset("detector.mjs"), { type: "module" });
      session.worker = worker;
      const node = new AudioWorkletNode(context, "lyreniq-capture", {
        channelCountMode: "explicit",
        channelCount: 1,
        outputChannelCount: [1],
        processorOptions: { hop: Math.round(rate * 0.04) },
      });
      session.node = node;
      const { port1, port2 } = new MessageChannel();
      node.port.postMessage(port1, [port1]);
      await new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        worker.onerror = (event) => reject(new Error(event.message));
        worker.onmessage = ({ data }) => (data.ready ? resolve() : reject(new Error(data.error)));
        worker.postMessage({ bytes, rate, a4, port: port2 }, [bytes, port2]);
      });
      signal.throwIfAborted();
      worker.onerror = (event) => failed(new Error(event.message));
      node.onprocessorerror = () => failed(new Error("AudioWorklet failed"));
      worker.onmessage = ({ data }) => {
        if (current !== session) return;
        worker.postMessage("ack");
        onFrame(data);
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          channelCount: 1,
          echoCancellation: { exact: false },
          noiseSuppression: { exact: false },
          autoGainControl: { exact: false },
        },
      });
      if (signal.aborted) {
        for (const track of stream.getTracks()) track.stop();
        signal.throwIfAborted();
      }
      session.stream = stream;
      const track = stream.getAudioTracks()[0];
      if (track?.readyState !== "live") throw new Error("Microphone unavailable");
      const settings = track.getSettings();
      if (processing.some((key) => settings[key] === true))
        throw new Error("Voice processing enabled");
      track.onended = () => failed(new Error("Microphone disconnected"));
      session.source = context.createMediaStreamSource(stream);
      // Web Audio zero-initializes the untouched output. Never monitor the microphone.
      session.source.connect(node).connect(context.destination);
      return {
        sampleRate: rate,
        processing: Object.fromEntries(processing.map((k) => [k, settings[k] ?? null])),
      };
    } catch (error) {
      if (current === session) await stop();
      throw error;
    }
  }
  return { start, stop };
}
