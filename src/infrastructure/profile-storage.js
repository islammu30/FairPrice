// Infrastructure: saving the profile and shrinking photos.
FP.LocalProfileRepository = class {
  load() {
    try { return new FP.Profile(JSON.parse(localStorage.getItem('fairpriceProfile')) || {}); } catch (e) { return new FP.Profile(); }
  }
  save(profile) { localStorage.setItem('fairpriceProfile', JSON.stringify(profile)); }
  remove() { try { localStorage.removeItem('fairpriceProfile'); } catch (e) { /* nothing stored */ } }
};

FP.PhotoProcessor = class {
  // Crops to a square of at most 400px so it fits in browser storage.
  async toDataUrl(file) {
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) throw new Error('Choose a JPG, PNG, GIF or WebP picture.');
    if (file.size > 5 * 1024 * 1024) throw new Error('The picture must be smaller than 5 MB.');
    const img = await createImageBitmap(file).catch(() => { throw new Error('That picture could not be opened.'); });
    const side = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(side, 400);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  }
};
