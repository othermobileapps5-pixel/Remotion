// Beauty Lens — 15 s Shorts reklama (Three.js shisha 3D, rakurslar bilan). Ssenariy: videos/beauty-lens.json
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Audio } from '@remotion/media';
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js';
import { createScene, H, W } from './scene';

export const BeautyLens: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gl = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const draw = useRef<((t: number) => void) | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Beauty Lens 3D', { timeoutInMilliseconds: 120000 }));

  useLayoutEffect(() => {
    (async () => {
      const buf = await (await fetch(staticFile('beauty-lens/Poppins-Bold.ttf'))).arrayBuffer();
      const face = new FontFace('PoppinsBL', buf.slice(0));
      document.fonts.add(await face.load());
      const font = new Font(new TTFLoader().parse(buf) as unknown as ConstructorParameters<typeof Font>[0]);
      draw.current = createScene(gl.current!, font);
      setReady(true);
    })().catch((e) => cancelRender(e));
  }, []);

  useLayoutEffect(() => {
    if (!ready || !draw.current) return;
    draw.current(frame / fps);
    // porlash: kichraytirilgan nusxa, faqat yorug' joylar
    const c = glow.current!.getContext('2d')!;
    c.filter = 'brightness(0.72) contrast(3) blur(4px)';
    c.drawImage(gl.current!, 0, 0, 180, 320);
    continueRender(handle);
  }, [frame, fps, ready, handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#02030c' }}>
      <canvas ref={gl} width={W} height={H} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <canvas ref={glow} width={180} height={320} style={{ position: 'absolute', width: '100%', height: '100%', mixBlendMode: 'screen', opacity: 0.4 }} />
      <Audio src={staticFile('beauty-lens/sfx.mp3')} />
    </AbsoluteFill>
  );
};
