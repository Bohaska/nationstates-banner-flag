// Decode full displayed frames, including GIFs that store only changing regions.
const GifArtwork = (() => {
  function open(bytes) {
    const reader = new GifCodec.GifReader(bytes);
    const { width, height } = reader;
    const frameCount = reader.numFrames();
    if (!width || !height || !frameCount) throw new Error('Empty GIF');

    function* frames() {
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      const context = canvas.getContext('2d');
      const pixels = context.createImageData(width, height);
      for (let index = 0; index < frameCount; index++) {
        const frame = reader.frameInfo(index);
        const previous = frame.disposal === 3 ? pixels.data.slice() : null;
        reader.decodeAndBlitFrameRGBA(index, pixels.data);
        context.putImageData(pixels, 0, 0);
        yield { canvas, delay: frame.delay * 10 };

        if (frame.disposal === 2) {
          // Match web browsers' transparent restore-to-background behavior.
          for (let y = frame.y; y < Math.min(frame.y + frame.height, height); y++) {
            const start = (y * width + frame.x) * 4;
            const end = (y * width + Math.min(frame.x + frame.width, width)) * 4;
            pixels.data.fill(0, start, end);
          }
        } else if (previous) {
          pixels.data.set(previous);
        }
      }
    }

    return { frameCount, repeat: reader.loopCount(), frames };
  }

  function quantizedPalette(rgba) {
    // Reserve index zero for transparency. Quantize only the visible colors.
    const opaque = new Uint8Array(rgba.length);
    let length = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < 128) continue;
      opaque[length++] = rgba[i];
      opaque[length++] = rgba[i + 1];
      opaque[length++] = rgba[i + 2];
      opaque[length++] = rgba[i + 3];
    }
    const colors = GifCodec.quantize(opaque.slice(0, length), 255);
    const mapped = GifCodec.applyPalette(rgba, colors);
    for (let i = 0; i < mapped.length; i++) {
      mapped[i] = rgba[i * 4 + 3] < 128 ? 0 : mapped[i] + 1;
    }
    return { mapped, palette: [[0, 0, 0], ...colors] };
  }

  function framePalette(rgba) {
    // Keep exact RGB values whenever the frame fits in a GIF color table.
    const palette = [[0, 0, 0]];
    const indices = new Map();
    const mapped = new Uint8Array(rgba.length / 4);
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < 128) continue;
      const red = rgba[i], green = rgba[i + 1], blue = rgba[i + 2];
      const rgb = (red << 16) | (green << 8) | blue;
      if (!indices.has(rgb)) {
        if (palette.length === 256) return quantizedPalette(rgba);
        indices.set(rgb, palette.length);
        palette.push([red, green, blue]);
      }
      mapped[i / 4] = indices.get(rgb);
    }
    if (palette.length === 1) palette.push([0, 0, 0]);
    return { mapped, palette };
  }

  function writeFrame(encoder, context, delay, repeat) {
    const { width, height } = context.canvas;
    const rgba = context.getImageData(0, 0, width, height).data;
    const { mapped, palette } = framePalette(rgba);
    encoder.writeFrame(mapped, width, height, {
      palette,
      delay,
      repeat: repeat ?? -1,
      transparent: true,
      transparentIndex: 0,
      dispose: 2,
    });
  }

  return { open, writeFrame };
})();
