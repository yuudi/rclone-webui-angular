export interface ExplorerLocation {
  readonly backend: string;
  readonly path: string;
}

export interface ExplorerPanel {
  readonly id: string;
  readonly tabIds: readonly string[];
  readonly activeTabId: string | null;
}

export function parseExplorerLocation(
  text: string,
  fallbackBackend = '',
): ExplorerLocation {
  if (text.startsWith('/')) {
    return { backend: '', path: text.slice(1) };
  }
  const colon = text.indexOf(':');
  const slash = text.indexOf('/');
  if (colon >= 0 && (slash < 0 || colon < slash)) {
    return { backend: text.slice(0, colon), path: text.slice(colon + 1) };
  }
  return { backend: fallbackBackend, path: text };
}

export function explorerFs(backend: string): string {
  return backend ? backend + ':' : '/';
}

export function formatExplorerLocation({
  backend,
  path,
}: ExplorerLocation): string {
  return explorerFs(backend) + path;
}

export function joinExplorerPath(path: string, name: string): string {
  return path && !path.endsWith('/') ? path + '/' + name : path + name;
}

export interface AppClipboard {
  readonly type: 'copy' | 'move';
  readonly backend: string;
  readonly items: readonly DirectoryItem[];
}

export interface DirectoryItem {
  IsDir: boolean;
  Path: string;
  Name: string;
  Size: number;
  MimeType: string;
  ModTime: Date;
}

export type EmptyObj = Record<string, never>;
