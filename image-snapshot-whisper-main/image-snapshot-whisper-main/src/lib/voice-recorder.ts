// Records microphone audio and stops automatically once the speaker goes quiet.
function encodeWav(chunks: readonly Float32Array[], sampleRate: number): Blob {
  const length = chunks.reduce((s, c) => s + c.length, 0);
  const bytes = new ArrayBuffer(44 + length * 2);
  const view = new DataView(bytes);
  const tag = (o: number, v: string) => { for (let i = 0; i < v.length; i++) view.setUint8(o + i, v.charCodeAt(i)); };
  tag(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); tag(8, "WAVE"); tag(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); tag(36, "data"); view.setUint32(40, length * 2, true);
  let o = 44;
  for (const c of chunks) for (const v of c) {
    const s = Math.max(-1, Math.min(1, v));
    view.setInt16(o, s * (s < 0 ? 32768 : 32767), true); o += 2;
  }
  return new Blob([bytes], { type: "audio/wav" });
}

export type ListenHandle = { result: Promise<File | null>; cancel: () => void; finish: () => void };

export async function listenUntilSilence(onLevel: (level: number) => void): Promise<ListenHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const ctx = new AudioContext();
  await ctx.resume();
  const source = ctx.createMediaStreamSource(stream);
  const node = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  let heardSpeech = false;
  let lastLoud = performance.now();
  const started = performance.now();
  let settle!: (f: File | null) => void;
  const result = new Promise<File | null>((r) => (settle = r));
  let ended = false;

  const end = async (keep: boolean) => {
    if (ended) return;
    ended = true;
    node.onaudioprocess = null;
    node.disconnect(); source.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    const blob = encodeWav(chunks, ctx.sampleRate);
    await ctx.close();
    onLevel(0);
    settle(keep && heardSpeech && blob.size > 8000 ? new File([blob], "speech.wav", { type: "audio/wav" }) : null);
  };

  node.onaudioprocess = (e) => {
    const data = new Float32Array(e.inputBuffer.getChannelData(0));
    chunks.push(data);
    let sum = 0;
    for (const v of data) sum += v * v;
    const rms = Math.sqrt(sum / data.length);
    onLevel(Math.min(1, rms * 8));
    const now = performance.now();
    if (rms > 0.025) { heardSpeech = true; lastLoud = now; }
    if (heardSpeech && now - lastLoud > 700) void end(true);
    else if (!heardSpeech && now - started > 10000) void end(false);
    else if (now - started > 60000) void end(true);
  };
  source.connect(node);
  node.connect(ctx.destination);

  return { result, cancel: () => void end(false), finish: () => void end(true) };
}
