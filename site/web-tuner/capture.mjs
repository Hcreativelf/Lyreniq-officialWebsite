// No DSP or playback on the rendering thread. Three transferable batches cap backlog.
class Capture extends AudioWorkletProcessor {
  constructor({ processorOptions: { hop } }) {
    super();
    this.hop = hop;
    this.free = Array.from({ length: 3 }, () => new Float32Array(hop));
    this.offset = 0;
    this.skipped = 0;
    this.port.onmessage = ({ data }) => {
      this.output = data;
      this.output.onmessage = ({ data: samples }) => this.free.push(samples);
    };
  }

  process(inputs) {
    const mono = inputs[0]?.[0];
    if (!this.output || !mono) return true;
    for (let i = 0; i < mono.length; i++) {
      if (!this.batch) {
        this.batch = this.free.pop();
        if (!this.batch) {
          this.skipped += mono.length - i;
          break;
        }
      }
      this.batch[this.offset++] = mono[i];
      if (this.offset === this.hop) {
        const samples = this.batch;
        this.output.postMessage({ samples, skipped: this.skipped }, [samples.buffer]);
        this.batch = null;
        this.offset = 0;
        this.skipped = 0;
      }
    }
    return true;
  }
}
registerProcessor("lyreniq-capture", Capture);
