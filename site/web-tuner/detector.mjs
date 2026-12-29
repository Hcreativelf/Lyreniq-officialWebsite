self.onmessage = async ({ data: { port, bytes, rate, a4 } }) => {
  try {
    const { instance } = await WebAssembly.instantiate(bytes);
    const dsp = instance.exports;
    const size = dsp.configure(rate, a4);
    if (!size) throw new RangeError("Unsupported sample rate or A4");
    const ptr = dsp.input_ptr();
    let filled = 0;
    let dropped = 0;
    let position = 0;
    // Keep at most one unacknowledged result when the page is busy.
    let pending = false;
    self.onmessage = () => {
      pending = false;
    };
    port.onmessage = ({ data: { samples, skipped } }) => {
      const tick = performance.now();
      // FFT scratch allocation may grow wasm memory. Rebind the view for every hop.
      const pcm = new Float32Array(dsp.memory.buffer, ptr, size);
      position += skipped + samples.length;
      dropped += skipped;
      if (skipped) filled = 0;
      pcm.copyWithin(0, samples.length);
      pcm.set(samples, size - samples.length);
      filled = Math.min(size, filled + samples.length);
      port.postMessage(samples, [samples.buffer]);
      if (pending) return;
      const code = filled < size ? 3 : dsp.analyze();
      if (code < 0) throw new Error("Invalid PCM");
      const pitch =
        code === 1
          ? {
              hz: dsp.metric(0),
              confidence: dsp.metric(1),
              midi: dsp.metric(2),
              targetHz: dsp.metric(3),
              cents: dsp.metric(4),
            }
          : null;
      pending = true;
      self.postMessage({
        status: ["noPitch", "detected", "lowConfidence", "listening"][code],
        pitch,
        dropped,
        time: position / rate,
        processingMs: performance.now() - tick,
      });
    };
    self.postMessage({ ready: true });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
