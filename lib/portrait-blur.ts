// Portrait blur: keep the person, blur what is behind them.
//
// A segmentation model runs on the outgoing camera frames, produces a soft mask
// of the person, and the frame is rebuilt on a canvas: a blurred copy of the
// whole frame underneath, the sharp person cut out by that mask on top. The
// canvas is published instead of the camera, so the other side receives the
// effect rather than a CSS trick.

export type BlurMode = "off" | "portrait" | "soft";

type Handle = {
  track: MediaStreamTrack;
  mode: BlurMode;
  stop: () => void;
};

const W = 640;
const H = 480;
const FPS = 24;

function makeSource(video: MediaStreamTrack): HTMLVideoElement {
  const el = document.createElement("video");
  el.srcObject = new MediaStream([video]);
  el.muted = true;
  el.playsInline = true;
  void el.play().catch(() => {});
  return el;
}

// Plain gaussian over the whole frame. Used when the model cannot load, and
// when the device is too weak to segment without dropping frames.
export function startSoftBlur(video: MediaStreamTrack): Handle {
  const src = makeSource(video);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  let raf = 0;
  const draw = () => {
    if (ctx) {
      ctx.filter = "blur(11px)";
      ctx.drawImage(src, -W * 0.04, -H * 0.04, W * 1.08, H * 1.08);
      ctx.filter = "none";
    }
    raf = requestAnimationFrame(draw);
  };
  draw();
  const track = canvas.captureStream(15).getVideoTracks()[0];
  return {
    track,
    mode: "soft",
    stop: () => {
      cancelAnimationFrame(raf);
      track.stop();
      src.srcObject = null;
    },
  };
}

export async function startPortraitBlur(video: MediaStreamTrack): Promise<Handle> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe");

  const create = (delegate: "GPU" | "CPU") =>
    vision.ImageSegmenter.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: "/models/selfie_segmenter.tflite", delegate },
      runningMode: "VIDEO",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });

  let segmenter: Awaited<ReturnType<typeof create>>;
  try {
    segmenter = await create("GPU");
  } catch {
    segmenter = await create("CPU");
  }

  const src = makeSource(video);
  await new Promise<void>((resolve) => {
    if (src.readyState >= 2) return resolve();
    src.onloadeddata = () => resolve();
    setTimeout(resolve, 2500);
  });

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const octx = out.getContext("2d")!;

  const person = document.createElement("canvas");
  person.width = W;
  person.height = H;
  const pctx = person.getContext("2d")!;

  const mask = document.createElement("canvas");
  const mctx = mask.getContext("2d", { willReadFrequently: false })!;

  let raf = 0;
  let last = 0;
  let busy = false;
  let lastMask: Float32Array | null = null;
  let maskW = 0;
  let maskH = 0;

  const paint = () => {
    // background: the same frame, blurred and slightly enlarged so the blur
    // does not pull transparent edges into the visible area
    octx.clearRect(0, 0, W, H);
    octx.filter = "blur(13px)";
    octx.drawImage(src, -W * 0.05, -H * 0.05, W * 1.1, H * 1.1);
    octx.filter = "none";

    if (lastMask) {
      // mask -> alpha channel, white where the person is
      const img = mctx.createImageData(maskW, maskH);
      const data = img.data;
      for (let i = 0; i < lastMask.length; i++) {
        const a = lastMask[i];
        const v = a < 0.25 ? 0 : a > 0.85 ? 255 : Math.round((a - 0.25) / 0.6 * 255);
        const o = i * 4;
        data[o] = 255;
        data[o + 1] = 255;
        data[o + 2] = 255;
        data[o + 3] = v;
      }
      mctx.putImageData(img, 0, 0);

      // sharp person, cut out by the mask, then laid over the blur
      pctx.clearRect(0, 0, W, H);
      pctx.globalCompositeOperation = "source-over";
      pctx.filter = "none";
      pctx.drawImage(src, 0, 0, W, H);
      pctx.globalCompositeOperation = "destination-in";
      pctx.filter = "blur(4px)";
      pctx.drawImage(mask, 0, 0, W, H);
      pctx.filter = "none";
      pctx.globalCompositeOperation = "source-over";
      octx.drawImage(person, 0, 0);
    }
  };

  const loop = () => {
    const now = performance.now();
    if (now - last > 1000 / FPS && src.readyState >= 2) {
      last = now;
      if (!busy) {
        busy = true;
        try {
          const res = segmenter.segmentForVideo(src, now);
          const conf = res.confidenceMasks?.[0];
          if (conf) {
            const floats = conf.getAsFloat32Array();
            maskW = conf.width;
            maskH = conf.height;
            if (mask.width !== maskW || mask.height !== maskH) {
              mask.width = maskW;
              mask.height = maskH;
            }
            lastMask = new Float32Array(floats);
          }
          res.close?.();
        } catch {
          // a dropped frame is not worth tearing the call down for
        }
        busy = false;
      }
      paint();
    }
    raf = requestAnimationFrame(loop);
  };

  // first mask before the first paint, so the very first frame is not a
  // personless blur
  try {
    const first = segmenter.segmentForVideo(src, performance.now());
    const conf = first.confidenceMasks?.[0];
    if (conf) {
      maskW = conf.width;
      maskH = conf.height;
      mask.width = maskW;
      mask.height = maskH;
      lastMask = new Float32Array(conf.getAsFloat32Array());
    }
    first.close?.();
  } catch {
    /* the loop will try again */
  }
  paint();
  raf = requestAnimationFrame(loop);

  const track = out.captureStream(FPS).getVideoTracks()[0];
  return {
    track,
    mode: "portrait",
    stop: () => {
      cancelAnimationFrame(raf);
      track.stop();
      src.srcObject = null;
      try {
        segmenter.close();
      } catch {
        /* already gone */
      }
    },
  };
}
