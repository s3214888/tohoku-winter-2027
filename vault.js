(function () {
  'use strict';

  const VAULT_STORAGE_KEY = 'tohoku-wagyu-2027-vault-k-v1';
  const VAULT_VER = '20261227-mail';
  const SHOP_IMG_VER = '20261228-localeat';
  const VAULT_URL = './vault.enc.json?v=' + VAULT_VER;

  let envelopeCache = null;
  let aesKeyCache = null;
  let decryptedData = null;
  const proofUrlCache = new Map();
  const shopUrlCache = new Map();

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function fetchEnvelope() {
    if (envelopeCache) return envelopeCache;
    const res = await fetch(VAULT_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('無法讀取加密憑證檔（HTTP ' + res.status + '）');
    envelopeCache = await res.json();
    return envelopeCache;
  }

  async function decryptWithPassphrase(passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('此瀏覽器環境不支援 Web Crypto 加密（請使用 HTTPS 網址開啟）');
    }
    const env = await fetchEnvelope();
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: b64ToBytes(env.salt),
        iterations: env.iter || 310000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(env.iv) },
      aesKey,
      b64ToBytes(env.ct)
    );
    const jsonStr = new TextDecoder().decode(plainBuf);
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !parsed.items) throw new Error('憑證格式錯誤');
    return { aesKey, data: parsed };
  }

  function revokeProofUrls() {
    for (const url of proofUrlCache.values()) {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    proofUrlCache.clear();
    for (const url of shopUrlCache.values()) {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    shopUrlCache.clear();
  }

  function matchEventVaultId(dayId, title) {
    const t = String(title || '');
    if (/IT772/.test(t)) return 'flight-go';
    if (/IT773/.test(t)) return 'flight-back';
    if (/GrandBach/i.test(t) && dayId === 'day-1') return 'hotel-grandbach';
    if (/仔虎/.test(t)) return 'res-kotora';
    if (/仁王丸/.test(t)) return 'res-niomaru';
    if (/おさしみ水族館/.test(t)) return 'res-osashimi';
    if (/司\s*東口|司・東口|牛タン焼専門店\s*司/.test(t)) return 'res-tsukasa';
    if (/東雲/.test(t)) return 'res-shinonome';
    if (/Richmond/i.test(t) && (dayId === 'day-4' || dayId === 'day-7')) return 'hotel-richmond';
    if (/07:15|JPN\s*TAXI|藏王山麓駅/.test(t) && dayId === 'day-5') return 'res-zaotaxi';
    if (/魚きがるに/.test(t)) return 'res-uokigaruni';
    if (/匡泉/.test(t)) return 'res-kyosen';
    if (/月岡ホテル/.test(t) && dayId === 'day-7') return 'hotel-tsukioka';
    if (/Dormy\s*Inn/i.test(t) && dayId === 'day-8') return 'hotel-dormy';
    if (dayId === 'day-9' && /天海のろばた/.test(t)) return 'res-tenkai';
    if (/牛たん料理\s*閣|牛舌.*閣/.test(t)) return 'res-kaku';
    return null;
  }

  window.TripVault = {
    isUnlocked() {
      return Boolean(decryptedData && decryptedData.items && aesKeyCache);
    },
    getItem(id) {
      if (!decryptedData || !decryptedData.items || !id) return null;
      return decryptedData.items[id] || null;
    },
    getAllCount() {
      if (!decryptedData || !decryptedData.items) return 0;
      return Object.keys(decryptedData.items).length;
    },
    getVjw() {
      if (!decryptedData || !decryptedData.vjw) return null;
      return decryptedData.vjw;
    },
    matchEventVaultId,
    async loadProofImageUrl(id) {
      if (!this.isUnlocked()) throw new Error('請先解鎖團員憑證');
      const item = this.getItem(id);
      if (!item || !item.proofImage) throw new Error('此項目尚無原信憑證圖');
      if (proofUrlCache.has(id)) return proofUrlCache.get(id);

      const res = await fetch('./' + item.proofImage + '?v=' + VAULT_VER);
      if (!res.ok) throw new Error('無法讀取加密憑證圖（HTTP ' + res.status + '）');
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.length <= 28) throw new Error('憑證圖格式異常');
      const iv = buf.subarray(0, 12);
      const ct = buf.subarray(12);
      const plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        aesKeyCache,
        ct
      );
      const blob = new Blob([plainBuf], { type: 'image/webp' });
      const blobUrl = URL.createObjectURL(blob);
      proofUrlCache.set(id, blobUrl);
      return blobUrl;
    },
    async loadShopImageUrl(id) {
      if (!this.isUnlocked()) throw new Error('請先解鎖團員憑證');
      if (!id) throw new Error('缺少商品編號');
      if (shopUrlCache.has(id)) return shopUrlCache.get(id);

      const res = await fetch('./shop-img/' + encodeURIComponent(id) + '.enc?v=' + SHOP_IMG_VER);
      if (!res.ok) throw new Error('無法讀取加密商品圖（HTTP ' + res.status + '）');
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.length <= 28) throw new Error('商品圖格式異常');
      const iv = buf.subarray(0, 12);
      const ct = buf.subarray(12);
      const plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        aesKeyCache,
        ct
      );
      const blob = new Blob([plainBuf], { type: 'image/webp' });
      const blobUrl = URL.createObjectURL(blob);
      shopUrlCache.set(id, blobUrl);
      return blobUrl;
    },
    async unlock(passphrase, remember, storage) {
      const clean = String(passphrase || '').trim();
      if (!clean) throw new Error('請輸入團員解鎖密碼');
      const { aesKey, data } = await decryptWithPassphrase(clean);
      revokeProofUrls();
      aesKeyCache = aesKey;
      decryptedData = data;
      if (storage) {
        try {
          if (remember) storage.setItem(VAULT_STORAGE_KEY, clean);
          else storage.removeItem(VAULT_STORAGE_KEY);
        } catch (_) {}
      }
      return data;
    },
    async tryAutoUnlock(storage) {
      if (!storage) return false;
      let saved = '';
      try { saved = storage.getItem(VAULT_STORAGE_KEY) || ''; } catch (_) {}
      if (!saved) return false;
      try {
        const { aesKey, data } = await decryptWithPassphrase(saved);
        revokeProofUrls();
        aesKeyCache = aesKey;
        decryptedData = data;
        return true;
      } catch (_) {
        try { storage.removeItem(VAULT_STORAGE_KEY); } catch (__) {}
        aesKeyCache = null;
        decryptedData = null;
        return false;
      }
    },
    lock(storage) {
      revokeProofUrls();
      aesKeyCache = null;
      decryptedData = null;
      if (storage) {
        try { storage.removeItem(VAULT_STORAGE_KEY); } catch (_) {}
      }
    }
  };
})();
