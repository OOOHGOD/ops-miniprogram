"use strict";

const PatrolPhotos = (() => {
  const samples = new Map([
    ["sample:wet", ["sample-floor-wet.webp", "货梯门前的地砖上有一片积水"]],
    ["sample:dry", ["sample-floor-dry.webp", "同一货梯门前的地面已干燥"]],
    ["sample:blocked", ["sample-sign-blocked.webp", "两个纸箱挡住了通道墙上的指示标识"]],
    ["sample:clear", ["sample-sign-clear.webp", "同一处纸箱已移开，墙上的指示标识完整可见"]]
  ]);
  const isLocal = ref => typeof ref === "string" && ref.startsWith("local:");
  let opening;
  let assets;
  function useAssets(store) { assets = store; }
  function assetIds(ref) {
    if (typeof ref !== "string" || !ref.startsWith("asset:")) return [];
    const ids = ref.slice(6).split("|");
    return ids.length === 2 && ids.every(id => /^[a-zA-Z0-9_-]+$/.test(id)) ? ids : [];
  }
  function assetUrl(ref, full = false) {
    const id = assetIds(ref)[full ? 0 : 1];
    return id ? "/_blob/" + encodeURIComponent(id) : "";
  }

  function database() {
    if (!opening) {
      opening = new Promise((resolve, reject) => {
        const request = indexedDB.open("property-patrol-ux-photos", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("files");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => { db.close(); opening = null; };
          resolve(db);
        };
      }).catch(error => { opening = null; throw error; });
    }
    return opening;
  }

  async function thumbnail(file) {
    const url = URL.createObjectURL(file);
    try {
      const source = new Image();
      source.src = url;
      await source.decode();
      const scale = Math.min(1, 320 / Math.max(source.naturalWidth, source.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
      canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => canvas.toBlob(blob => {
        if (blob) resolve(blob); else reject(new Error("无法生成缩略图"));
      }, "image/webp", 0.84));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function add(file) {
    let preview;
    try {
      if (!file.size || file.type === "image/svg+xml" || /\.svgz?$/i.test(file.name)) throw new Error();
      preview = await thumbnail(file);
    } catch {
      throw new Error("无法读取这张照片，请选择手机可预览的 JPG、PNG 或 WebP 图片。");
    }
    if (assets) {
      let original;
      try {
        original = await assets.upload(file);
      } catch (error) {
        throw new Error(error.code === "too_large" ? "这张照片超过本机评审页的文件容量，请选择较小的照片。" : "照片未能存入本机评审页，请检查存储后重试。");
      }
      let small = original;
      try { small = await assets.upload(preview); } catch {}
      return "asset:" + original.id + "|" + small.id;
    }
    const id = "local:" + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
    try {
      const db = await database();
      await new Promise((resolve, reject) => {
        const write = db.transaction("files", "readwrite");
        const files = write.objectStore("files");
        write.oncomplete = resolve;
        write.onabort = () => reject(write.error);
        files.add(file, id);
        files.add(preview, id + "/thumb");
      });
    } catch {
      throw new Error("照片未能保存在本机，请检查浏览器存储空间后重试。");
    }
    return id;
  }

  function unavailable(img) {
    const frame = img.closest(".photo-frame");
    if (!frame) return;
    img.hidden = true;
    const fallback = frame.querySelector(".photo-fallback");
    fallback.hidden = false;
    fallback.lastElementChild.textContent = "照片暂不可用";
  }

  async function loadImage(img) {
    let url;
    try {
      const db = await database();
      const blob = await new Promise((resolve, reject) => {
        const read = db.transaction("files").objectStore("files").get(img.dataset.localPhoto);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      if (!img.isConnected) return;
      if (!blob) throw new Error();
      url = URL.createObjectURL(blob);
      img.src = url;
      await img.decode();
    } catch {
      unavailable(img);
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  async function discard(ref) {
    try {
      const ids = assetIds(ref);
      if (ids.length && assets) {
        await Promise.allSettled(Array.from(new Set(ids), id => assets.delete(id)));
        return;
      }
      if (!isLocal(ref)) return;
      const db = await database();
      const files = db.transaction("files", "readwrite").objectStore("files");
      files.delete(ref);
      files.delete(ref + "/thumb");
    } catch {}
  }

  function hydrate(root) {
    return Promise.all(Array.from(root.querySelectorAll("img[data-local-photo]"), loadImage));
  }

  return { samples, isLocal, assetUrl, useAssets, add, discard, hydrate, unavailable };
})();
