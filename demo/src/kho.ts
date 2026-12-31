/* Kho trong trình duyệt (IndexedDB). Hết chỗ hoặc bị chặn thì giữ tạm trong bộ nhớ tới khi đóng trang. */
type Ngan = "ke" | "tep" | "xuat" | "gop_y" | "soi";
const NGAN: Ngan[] = ["ke", "tep", "xuat", "gop_y", "soi"], NHO: Record<string, Map<string, any>> = Object.fromEntries(NGAN.map((n) => [n, new Map()]));
const mo = new Promise<IDBDatabase | null>((ok) => { try { const r = indexedDB.open("tu-edit-video", 1); r.onupgradeneeded = () => NGAN.forEach((n) => r.result.createObjectStore(n)); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const chay = async (n: Ngan, k: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest) => { const d = await mo; if (!d) return undefined; return new Promise<any>((ok, hong) => { const t = d.transaction(n, k), r = f(t.objectStore(n)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => hong(t.error ?? r.error); }); };
export const lay = async (n: Ngan, k: string) => NHO[n].get(k) ?? (await chay(n, "readonly", (s) => s.get(k)).catch(() => undefined));
export const dat = async (n: Ngan, k: string, v: any) => { try { await chay(n, "readwrite", (s) => s.put(v, k)); if (!(await mo)) throw 0; NHO[n].delete(k); return true; } catch { NHO[n].set(k, v); return false; } };
export const bo = async (n: Ngan, k: string) => { NHO[n].delete(k); await chay(n, "readwrite", (s) => s.delete(k)).catch(() => {}); };
export const tatCa = async (n: Ngan): Promise<[string, any][]> => { const k = (await chay(n, "readonly", (s) => s.getAllKeys()).catch(() => [])) ?? [], v = (await chay(n, "readonly", (s) => s.getAll()).catch(() => [])) ?? []; return [...new Map([...k.map((x: string, i: number) => [x, v[i]] as [string, any]), ...NHO[n]])]; };
