// MIDI targets in playing order as described in each guide.
export const instruments = {
  guitar: ["Guitar", "吉他", [
    ["Standard", "标准", [40,45,50,55,59,64]],
    ["Drop D", "Drop D", [38,45,50,55,59,64]],
  ]],
  ukulele: ["Ukulele", "尤克里里", [
    ["High G", "高 G", [67,60,64,69]],
    ["Low G", "低 G", [55,60,64,69]],
  ]],
  violin: ["Violin", "小提琴", [["Standard", "标准", [55,62,69,76]]]],
  bass: ["Bass", "贝斯", [
    ["4 strings", "4 弦", [28,33,38,43]],
    ["5 strings", "5 弦", [23,28,33,38,43]],
  ]],
  guzheng: ["Guzheng", "古筝", [
    ["D pentatonic", "D 调", [38,40,42,45,47,50,52,54,57,59,62,64,66,69,71,74,76,78,81,83,86]],
  ]],
  erhu: ["Erhu", "二胡", [
    ["D · 1–5", "D 调 · 1–5", [62,69]],
    ["G · 5–2", "G 调 · 5–2", [62,69]],
  ]],
  pipa: ["Pipa", "琵琶", [["Standard", "标准", [45,50,52,57]]]],
  guqin: ["Guqin", "古琴", [
    ["Zhengdiao", "正调", [36,38,41,43,45,48,50]],
    ["Ruibin", "蕤宾调", [36,38,41,43,46,48,50]],
  ]],
  dizi: ["Dizi", "竹笛", [
    ["D", "D 调", [69,71,73,74,76,78,79,81]],
    ["C", "C 调", [67,69,71,72,74,76,77,79]],
    ["G", "G 调", [74,76,78,79,81,83,84,86]],
  ]],
  yangqin: ["Yangqin", "扬琴", [
    ["402 · G2–A6", "402 · G2–A6", Array.from({ length: 51 }, (_, i) => 43 + i)],
  ]],
};

export const frequency = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
export function note(midi) {
  const name = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"][midi % 12];
  return name + (Math.floor(midi / 12) - 1);
}
