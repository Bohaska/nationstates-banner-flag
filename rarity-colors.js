const RarityColors = (() => {
  const options = [
    { name: 'Legendary', value: 'legendary' },
    { name: 'Common', value: '#636363' },
    { name: 'Uncommon', value: '#3C9F27' },
    { name: 'Rare', value: '#2BADD4' },
    { name: 'Ultra Rare', value: '#F47CF4' },
    { name: 'Epic', value: '#F0A680' },
  ];

  function profileFor(color) {
    if (!color || color === 'legendary') return null;
    const rgb = Number.parseInt(color.slice(1), 16);
    return {
      red: (rgb >> 16) / 255,
      green: ((rgb >> 8) & 255) / 255,
      blue: (rgb & 255) / 255,
      grayscale: color === '#636363',
    };
  }

  function luminosity(red, green, blue) {
    // Neutral Saturation blend uses the base pixel's luminosity.
    return .30 * red + .59 * green + .11 * blue;
  }

  function tint(context, { red, green, blue, grayscale }, strength) {
    const { width, height } = context.canvas;
    const pixels = context.getImageData(0, 0, width, height);
    const data = pixels.data;

    for (let i = 0; i < data.length; i += 4) {
      if (grayscale) {
        const tintedGray = luminosity(data[i], data[i + 1], data[i + 2]) * red;
        data[i] += (tintedGray - data[i]) * strength;
        data[i + 1] += (tintedGray - data[i + 1]) * strength;
        data[i + 2] += (tintedGray - data[i + 2]) * strength;
      } else {
        data[i] *= 1 + (red - 1) * strength;
        data[i + 1] *= 1 + (green - 1) * strength;
        data[i + 2] *= 1 + (blue - 1) * strength;
      }
    }
    context.putImageData(pixels, 0, 0);
  }

  function compensate(context, { red, green, blue, grayscale }, strength) {
    const { width, height } = context.canvas;
    const pixels = context.getImageData(0, 0, width, height);
    const data = pixels.data;

    for (let i = 0; i < data.length; i += 4) {
      if (grayscale) {
        const gray = luminosity(data[i], data[i + 1], data[i + 2]);
        if (gray >= 255) continue;
        // Moving toward white raises luminosity without clipping one channel early.
        const lift = (Math.min(255, gray / red) - gray) / (255 - gray) * strength;
        data[i] += (255 - data[i]) * lift;
        data[i + 1] += (255 - data[i + 1]) * lift;
        data[i + 2] += (255 - data[i + 2]) * lift;
      } else {
        data[i] += (Math.min(255, data[i] / red) - data[i]) * strength;
        data[i + 1] += (Math.min(255, data[i + 1] / green) - data[i + 1]) * strength;
        data[i + 2] += (Math.min(255, data[i + 2] / blue) - data[i + 2]) * strength;
      }
    }
    context.putImageData(pixels, 0, 0);
  }

  return { options, profileFor, tint, compensate };
})();
