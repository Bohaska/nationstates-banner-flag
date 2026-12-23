const FlagSize = (() => {
  const limit = 150_000;

  async function fit(initialSize, encode) {
    let size = initialSize;
    while (true) {
      const blob = await encode(size);
      if (!blob) return null;
      if (blob.size < limit) return { blob, size };
      if (size === 1) throw new Error('The flag cannot fit under 150 KB.');
      const reduction = Math.max(.5, Math.min(.95, Math.sqrt(limit / blob.size)));
      size = Math.max(1, Math.floor(size * reduction));
    }
  }

  async function fitPng(source) {
    let canvas = source;
    const result = await fit(source.width, (size) => {
      if (size !== source.width) {
        canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, 0, 0, size, size);
      }
      return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('The PNG could not be created.'));
        }, 'image/png');
      });
    });
    return { ...result, canvas };
  }

  function description({ blob, size }) {
    return `${size} × ${size} px · ${blob.size.toLocaleString('en-US')} bytes`;
  }

  return { fit, fitPng, description };
})();
