const language = document.documentElement.lang === "zh-CN" ? "zh-CN" : "en";
const words = language === "zh-CN" ? {
  listening: "正在监听…", noPitch: "未检测到稳定音高", lowConfidence: "音高置信度较低", detected: "已检测到音高",
  permission: "麦克风权限未获准。请在浏览器站点设置中允许访问后重试。", missing: "未找到可用麦克风。",
  busy: "麦克风正被占用或暂不可用。请关闭其他使用它的应用后重试。", settings: "麦克风无法提供所需的输入设置。", disconnected: "麦克风已断开。重新连接后请再次开始监听。",
  processing: "浏览器未确认回声消除、降噪和自动增益控制均已关闭，已停止监听。",
  unsupported: "此浏览器或连接不支持安全的本地麦克风调音。请使用 HTTPS 或 localhost 上的现代浏览器。",
  failed: "调音器无法启动。请检查麦克风连接并重试。", range: "A4 校准须在 400–480 Hz 之间。",
} : {
  listening: "Listening…", noPitch: "No stable pitch detected", lowConfidence: "Pitch confidence is low", detected: "Pitch detected",
  permission: "Microphone permission was denied. Allow access in this site's browser settings and try again.", missing: "No available microphone was found.",
  busy: "The microphone is busy or unavailable. Close other apps using it and try again.", settings: "The microphone cannot provide the requested input settings.", disconnected: "The microphone disconnected. Reconnect it and start listening again.",
  processing: "The browser could not confirm echo cancellation, noise suppression and automatic gain control are all off. Listening stopped.",
  unsupported: "Secure local microphone tuning is not supported here. Use a modern browser over HTTPS or localhost.",
  failed: "The tuner could not start. Check the microphone connection and try again.", range: "A4 calibration must be between 400 and 480 Hz.",
};
const byId = (id) => document.getElementById(id);
const startButton = byId("start");
const stopButton = byId("stop");
const status = byId("status");
let tuner;
let generation = 0;
function clearReading() {
  byId("note").textContent = "—";
  byId("frequency").textContent = "— Hz";
  byId("cents").textContent = "— cents";
}
function showError(error) {
  const name = error?.name ?? "";
  byId("error").textContent = name === "NotAllowedError" || name === "SecurityError" ? words.permission
    : name === "NotFoundError" || name === "DevicesNotFoundError" ? words.missing
      : name === "NotReadableError" ? words.busy
        : name === "OverconstrainedError" ? words.settings
          : /Voice processing enabled|Processing settings not confirmed/.test(error?.message ?? "") ? words.processing
            : /Microphone disconnected/.test(error?.message ?? "") ? words.disconnected
              : /Secure context/.test(error?.message ?? "") ? words.unsupported : words.failed;
  byId("error").hidden = false;
  status.textContent = "";
  clearReading();
}
async function stop() {
  const stopped = ++generation;
  stopButton.disabled = true;
  const old = tuner;
  tuner = undefined;
  await old?.stop();
  if (generation !== stopped) return;
  clearReading();
  status.textContent = document.documentElement.lang === "zh-CN" ? "已停止" : "Stopped";
  startButton.disabled = false;
  stopButton.disabled = true;
  byId("a4").disabled = false;
}
startButton.addEventListener("click", async () => {
  const a4 = Number(byId("a4").value);
  if (!Number.isFinite(a4) || a4 < 400 || a4 > 480) {
    byId("error").textContent = words.range;
    byId("error").hidden = false;
    return;
  }
  byId("error").hidden = true;
  clearReading();
  status.textContent = words.listening;
  startButton.disabled = true;
  stopButton.disabled = false;
  byId("a4").disabled = true;
  const mine = ++generation;
  try {
    const { createTuner } = await import("../web-tuner/tuner.mjs");
    if (mine !== generation) return;
    tuner = createTuner({ a4, onFrame: (frame) => {
      if (mine !== generation) return;
      if (!frame.pitch) { status.textContent = words[frame.status] ?? words.noPitch; clearReading(); return; }
      status.textContent = words.detected;
      const names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
      byId("note").textContent = `${names[((frame.pitch.midi % 12) + 12) % 12]}${Math.floor(frame.pitch.midi / 12) - 1}`;
      byId("frequency").textContent = `${frame.pitch.hz.toFixed(2)} Hz`;
      byId("cents").textContent = `${frame.pitch.cents >= 0 ? "+" : ""}${frame.pitch.cents.toFixed(1)} cents`;
    }, onError: (error) => { if (mine === generation) { showError(error); void stop(); } } });
    const info = await tuner.start();
    if (mine !== generation) return;
    if (["echoCancellation", "noiseSuppression", "autoGainControl"].some((key) => info.processing[key] !== false)) {
      await stop();
      showError(new Error("Processing settings not confirmed"));
      return;
    }
    status.textContent = `${words.listening} ${info.sampleRate} Hz`;
  } catch (error) {
    if (mine === generation) { tuner = undefined; startButton.disabled = false; stopButton.disabled = true; byId("a4").disabled = false; showError(error); }
  }
});
stopButton.addEventListener("click", () => void stop());
window.addEventListener("pagehide", () => { void stop(); });
