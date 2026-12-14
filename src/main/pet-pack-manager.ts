import { app } from 'electron';
import { cp, mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { atomicWriteJson } from './persistence';

export const BUILTIN_PET_ID = 'xiaobao';
export const BUILTIN_PET_NAME = '小宝';

export interface PetPackStateDef {
  frames: string[];
  frameDurationMs?: number;
  loop?: boolean;
}

export interface PetPackManifest {
  schema?: string;
  id: string;
  name: string;
  breed?: string;
  persona?: string;
  version?: string;
  canvas?: number;
  anchorY?: number;
  poster?: string;
  tray?: string;
  theme?: { bubbleBorder?: string };
  tapLines?: string[];
  states: Record<string, PetPackStateDef>;
}

export interface PetInfo {
  id: string;
  name: string;
  breed: string;
  persona: string;
  builtin: boolean;
  active: boolean;
  packDir?: string;
  trayPath?: string;
  posterPath?: string;
  frameCount: number;
  warning?: string;
}

export interface LoadedPack {
  dir: string;
  manifest: PetPackManifest;
}

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,40}$/;
let cachedActiveId: string | undefined;
let cachedPacks: Map<string, LoadedPack> | undefined;

export function rosterFile(): string {
  return path.join(app.getPath('userData'), 'pet-roster.json');
}

/** 外部包搜索根，优先级从低到高：随程序分发 -> 用户数据(导入) -> 环境变量(测试)。 */
export function packRoots(): string[] {
  const roots: string[] = [];
  if (app.isPackaged) {
    roots.push(path.join(path.dirname(app.getPath('exe')), 'pet-packs'));
  } else {
    roots.push(path.join(process.cwd(), 'pet-packs'));
  }
  roots.push(path.join(app.getPath('userData'), 'pet-packs'));
  if (process.env.PET_PACKS_DIR) roots.push(path.resolve(process.env.PET_PACKS_DIR));
  return [...new Set(roots.map((r) => path.resolve(r)))];
}

export function userPacksDir(): string {
  return path.join(app.getPath('userData'), 'pet-packs');
}

async function readActiveIdFromDisk(): Promise<string> {
  try {
    const raw = JSON.parse(await readFile(rosterFile(), 'utf8')) as { activePetId?: unknown };
    if (typeof raw.activePetId === 'string' && raw.activePetId) return raw.activePetId;
  } catch {
    // 首次使用或文件损坏都回退内置小宝
  }
  return BUILTIN_PET_ID;
}

export async function getActivePetId(): Promise<string> {
  if (!cachedActiveId) cachedActiveId = await readActiveIdFromDisk();
  return cachedActiveId;
}

export async function setActivePetId(id: string): Promise<void> {
  cachedActiveId = id;
  await atomicWriteJson(rosterFile(), { activePetId: id, updatedAt: new Date().toISOString() });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

async function loadPack(dir: string): Promise<LoadedPack | { warning: string }> {
  const jsonPath = path.join(dir, 'pet.json');
  let manifest: PetPackManifest;
  try {
    manifest = JSON.parse(await readFile(jsonPath, 'utf8')) as PetPackManifest;
  } catch (error) {
    return { warning: `pet.json 无法解析: ${(error as Error).message}` };
  }
  if (!manifest || typeof manifest.id !== 'string' || !ID_RE.test(manifest.id)) {
    return { warning: 'pet.json 缺少合法 id（小写字母/数字/_-）' };
  }
  if (typeof manifest.name !== 'string' || !manifest.name) {
    return { warning: 'pet.json 缺少 name' };
  }
  if (!isObject(manifest.states) || !isObject(manifest.states.idle)) {
    return { warning: 'pet.json 缺少 states.idle' };
  }
  const idleFrames = manifest.states.idle.frames;
  if (!Array.isArray(idleFrames) || idleFrames.length === 0) {
    return { warning: 'states.idle.frames 为空' };
  }
  const firstFrame = idleFrames[0];
  if (typeof firstFrame !== 'string' || !firstFrame) {
    return { warning: 'states.idle.frames 首帧路径非法' };
  }
  try {
    await stat(path.join(dir, firstFrame));
  } catch {
    return { warning: `首帧文件不存在: ${firstFrame}` };
  }
  if (manifest.tray) {
    try { await stat(path.join(dir, manifest.tray)); } catch { /* 托盘缺失不致命 */ }
  }
  return { dir, manifest };
}

/** 扫描所有根目录；同 id 高优先级根覆盖低优先级。 */
export async function scanPacks(force = false): Promise<Map<string, LoadedPack>> {
  if (cachedPacks && !force) return cachedPacks;
  const merged = new Map<string, LoadedPack>();
  for (const root of packRoots()) {
    let entries: string[] = [];
    try {
      entries = (await readFileDirNames(root)).filter((n) => !n.startsWith('_') && !n.startsWith('.'));
    } catch {
      continue;
    }
    for (const name of entries) {
      const dir = path.join(root, name);
      try {
        const st = await stat(dir);
        if (!st.isDirectory()) continue;
      } catch { continue; }
      const loaded = await loadPack(dir);
      if ('manifest' in loaded) merged.set(loaded.manifest.id, loaded);
    }
  }
  cachedPacks = merged;
  return merged;
}

// 间接封装，便于 mock 与统一错误处理
async function readFileDirNames(dir: string): Promise<string[]> {
  const { readdir } = await import('node:fs/promises');
  return readdir(dir);
}

export async function listPets(): Promise<PetInfo[]> {
  const activeId = await getActivePetId();
  const packs = await scanPacks();
  const result: PetInfo[] = [{
    id: BUILTIN_PET_ID,
    name: BUILTIN_PET_NAME,
    breed: '马士提夫獒犬',
    persona: '内置的小宝，完整互动、散步、作息与程序员技巧。',
    builtin: true,
    active: activeId === BUILTIN_PET_ID || !packs.has(activeId),
    frameCount: 0,
  }];

  for (const [id, pack] of packs) {
    const m = pack.manifest;
    const frameCount = Object.values(m.states).reduce(
      (sum, st) => sum + (Array.isArray(st.frames) ? st.frames.length : 0), 0);
    result.push({
      id,
      name: m.name,
      breed: m.breed ?? '自定义宠物',
      persona: m.persona ?? '',
      builtin: false,
      active: activeId === id,
      packDir: pack.dir,
      trayPath: m.tray ? path.join(pack.dir, m.tray) : undefined,
      posterPath: m.poster ? path.join(pack.dir, m.poster) : undefined,
      frameCount,
    });
  }
  return result;
}

export async function getActiveExternalPack(): Promise<LoadedPack | null> {
  const activeId = await getActivePetId();
  if (activeId === BUILTIN_PET_ID) return null;
  const packs = await scanPacks();
  return packs.get(activeId) ?? null;
}

export function runtimeHtmlPath(pack: LoadedPack): string {
  return path.join(pack.dir, 'runtime', 'pet.html');
}

export async function resolveSwitcherHtml(): Promise<string | null> {
  const { existsSync } = await import('node:fs');
  for (const root of packRoots()) {
    const candidate = path.join(root, '_switcher', 'index.html');
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** 导入用户选择的宠物包目录（含 pet.json）到可写的 userData/pet-packs。 */
export async function importPack(srcDir: string): Promise<string> {
  const loaded = await loadPack(srcDir);
  if (!('manifest' in loaded)) throw new Error(loaded.warning);
  const dest = path.join(userPacksDir(), loaded.manifest.id);
  await mkdir(userPacksDir(), { recursive: true });
  await cp(srcDir, dest, { recursive: true });
  cachedPacks = undefined;
  return loaded.manifest.id;
}
