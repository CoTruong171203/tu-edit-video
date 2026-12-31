/* Khung xem trước: chạy đúng thành phần dùng để xuất video, trong trình duyệt. xem_truoc.py gói tệp này thành xem.js */
import React from "react";
import { createRoot } from "react-dom/client";
import { Player, PlayerRef } from "@remotion/player";
import { TuEdit } from "../dung_hinh/index";

let dat: ((x: any) => void) | null = null, may: PlayerRef | null = null, cho: any = null;
const nghe: Record<string, ((x?: any) => void)[]> = {};
const bao = (k: string, x?: any) => (nghe[k] ?? []).forEach((f) => f(x));

const Khung = () => {
  const [x, setX] = React.useState<any>(cho), r = React.useRef<PlayerRef>(null);
  React.useEffect(() => { dat = setX; if (cho) setX(cho); }, []);
  React.useEffect(() => {
    const p = r.current;
    if (!p) return;
    may = p;
    const f = (e: any) => bao("khung", e.detail.frame / 30), a = () => bao("phat"), b = () => bao("dung"), c = () => bao("cho"), d = () => bao("tiep");
    p.addEventListener("frameupdate", f); p.addEventListener("play", a); p.addEventListener("pause", b); p.addEventListener("ended", b); p.addEventListener("waiting", c); p.addEventListener("resume", d);
    return () => { p.removeEventListener("frameupdate", f); p.removeEventListener("play", a); p.removeEventListener("pause", b); p.removeEventListener("ended", b); p.removeEventListener("waiting", c); p.removeEventListener("resume", d); };
  }, [!!x]);
  if (!x) return null;
  return <Player ref={r} component={TuEdit as any} inputProps={x} durationInFrames={Math.max(1, Math.round(x.tong * 30))} compositionWidth={1080} compositionHeight={1920} fps={30}
    style={{ width: "100%", height: "100%" }} controls={false} clickToPlay={false} doubleClickToFullscreen={false} spaceKeyToPlayOrPause={false} numberOfSharedAudioTags={0} initiallyMuted acknowledgeRemotionLicense />;
};

(window as any).XEM = {
  gan: (el: HTMLElement) => createRoot(el).render(<Khung />),
  dat: (goc: string, props: any) => { (window as any).remotion_staticBase = goc; cho = props; dat?.(props); },
  phat: () => may?.play(), dung: () => may?.pause(), dangPhat: () => !!may?.isPlaying(),
  toi: (t: number) => may?.seekTo(Math.max(0, Math.round(t * 30))), luc: () => (may?.getCurrentFrame() ?? 0) / 30,
  nghe: (k: string, f: (x?: any) => void) => { (nghe[k] ??= []).push(f); },
};
