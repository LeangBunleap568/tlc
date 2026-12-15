export const UPLOAD_NOTE =
  'Uploads stay in this browser only. There is no backend or cloud storage yet, so images and videos are kept as local data URLs or blob URLs and are not shared with other devices.';
export const MEDIA_STORAGE = 'local';

export function uploadMedia(file) {
  return Promise.resolve({
    url: URL.createObjectURL(file),
    name: file.name,
    size: file.size,
    storage: MEDIA_STORAGE,
  });
}

export function pickFiles(accept, multi, cb) {
  try {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.multiple = !!multi;
    i.onchange = () => {
      const fs = Array.prototype.slice.call(i.files || []);
      if (fs.length) cb(fs);
    };

    i.click();
  } catch (e) {}
}

export function loadImg(file, max) {
  return fileToImg(file, max).then(
    (url) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () =>
          res({
            url,
            w: im.naturalWidth || im.width,
            h: im.naturalHeight || im.height,
          });
        im.onerror = () => res(null);
        im.src = url;
      })
  );
}

export function urlImg(url) {
  return new Promise((res) => {
    const im = new Image();
    if (/^https?:/i.test(url) && url.indexOf(location.origin) !== 0) im.crossOrigin = 'anonymous';
    im.onload = () =>
      res({
        url,
        w: im.naturalWidth || im.width,
        h: im.naturalHeight || im.height,
      });
    im.onerror = () => res(null);
    im.src = url;
  });
}

export function vidMeta(url) {
  return new Promise((res) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.onloadedmetadata = () =>
      res({
        dur: isFinite(v.duration) ? v.duration : 0,
        w: v.videoWidth,
        h: v.videoHeight,
      });
    v.onerror = () => res(null);
    v.src = url;
  });
}

export function cropVideo(mx, onProg) {
  return new Promise((res, rej) => {
    try {
      if (typeof MediaRecorder === 'undefined') {
        rej(new Error('norec'));
        return;
      }

      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.src = mx.src;
      const a = mx.aw / mx.ah,
        L = mx.out || 960;
      const W = a >= 1 ? L : Math.round(L * a),
        H = a >= 1 ? Math.round(L / a) : L;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      const mt = types.find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
      let rec = null,
        chunks = [],
        done = false,
        raf = 0;
      const draw = () => {
        if (done) return;
        const nw = v.videoWidth,
          nh = v.videoHeight;
        if (nw && nh) {
          const s0 = Math.max(W / nw, H / nh) * mx.zoom;
          const sw = W / s0,
            sh = H / s0;
          g.drawImage(v, ((nw - sw) * mx.px) / 100, ((nh - sh) * mx.py) / 100, sw, sh, 0, 0, W, H);
        }

        const t = v.currentTime;
        onProg && onProg(Math.max(0, Math.min(1, (t - mx.t0) / Math.max(0.1, mx.t1 - mx.t0))));
        if (t >= mx.t1 || v.ended) {
          done = true;
          v.pause();
          try {
            rec.stop();
          } catch (e) {}
          return;
        }

        raf = requestAnimationFrame(draw);
      };

      v.onerror = () => rej(new Error('load'));
      v.onloadeddata = () => {
        v.currentTime = mx.t0 || 0;
      };

      v.onseeked = () => {
        if (rec) return;
        try {
          g.drawImage(v, 0, 0, 1, 1);
          c.toDataURL();
        } catch (e) {
          rej(new Error('cors'));
          return;
        }

        const st = c.captureStream(30);
        rec = mt
          ? new MediaRecorder(st, {
              mimeType: mt,
              videoBitsPerSecond: 2500000,
            })
          : new MediaRecorder(st);
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size) chunks.push(e.data);
        };

        rec.onstop = () => {
          cancelAnimationFrame(raf);
          const b = new Blob(chunks, {
            type: mt.split(';')[0] || 'video/webm',
          });

          res({
            url: URL.createObjectURL(b),
            kb: Math.round(b.size / 1024),
          });
        };

        rec.start(250);
        v.play()
          .then(() => {
            raf = requestAnimationFrame(draw);
          })
          .catch(() => rej(new Error('play')));
      };
    } catch (e) {
      rej(e);
    }
  });
}

export function cropImg(mx) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      try {
        const a = mx.aw / mx.ah,
          L = mx.out;
        const W = a >= 1 ? L : Math.round(L * a),
          H = a >= 1 ? Math.round(L / a) : L;
        const s0 = Math.max(W / mx.nw, H / mx.nh) * mx.zoom;
        const sw = W / s0,
          sh = H / s0;
        const sx = ((mx.nw - sw) * mx.px) / 100,
          sy = ((mx.nh - sh) * mx.py) / 100;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
        res(c.toDataURL('image/jpeg', mx.q));
      } catch (e) {
        res(mx.src);
      }
    };

    im.onerror = () => res(mx.src);
    im.src = mx.src;
  });
}

export function fileToImg(file, max) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        try {
          const k = Math.min(1, max / Math.max(im.width, im.height)),
            c = document.createElement('canvas');
          c.width = Math.round(im.width * k);
          c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.85));
        } catch (e) {
          res(fr.result);
        }
      };

      im.onerror = () => res(fr.result);
      im.src = fr.result;
    };

    fr.readAsDataURL(file);
  });
}

const VIDEO_DB = 'tlc-media';

const VIDEO_STORE = 'reel-videos';

function openVideoDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }

    const req = indexedDB.open(VIDEO_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(VIDEO_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function runVideoStore(mode, action) {
  return openVideoDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(VIDEO_STORE, mode);
        const req = action(tx.objectStore(VIDEO_STORE));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
      })
  );
}

export function storeReelVideo(reelId, blobUrl) {
  return fetch(blobUrl)
    .then((res) => res.blob())
    .then((blob) => runVideoStore('readwrite', (store) => store.put(blob, String(reelId))))
    .catch(() => null);
}

export function removeReelVideo(reelId) {
  return runVideoStore('readwrite', (store) => store.delete(String(reelId))).catch(() => null);
}

export function loadReelVideos(reelIds) {
  return Promise.all(
    reelIds.map((id) =>
      runVideoStore('readonly', (store) => store.get(String(id)))
        .then((blob) => (blob ? [id, URL.createObjectURL(blob)] : null))
        .catch(() => null)
    )
  ).then((pairs) => Object.fromEntries(pairs.filter(Boolean)));
}

export function captureVideoFrame(url, { at = 1, maxSize = 720, quality = 0.85 } = {}) {
  return new Promise((resolve) => {
    let done = false;

    const finish = (value) => {
      if (done) return;
      done = true;
      resolve(value);
    };

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    if (/^https?:/i.test(url) && url.indexOf(window.location.origin) !== 0) video.crossOrigin = 'anonymous';
    video.onloadedmetadata = () => {
      const length = video.duration;
      video.currentTime = Number.isFinite(length) && length > 0 ? Math.min(at, length * 0.25) : 0;
    };

    video.onseeked = () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) return finish(null);
        const scale = Math.min(1, maxSize / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', quality));
      } catch (e) {
        finish(null);
      }
    };

    video.onerror = () => finish(null);
    setTimeout(() => finish(null), 10000);
    video.src = url;
  });
}
