export type GistFile = {
  content?: string;
  truncated?: boolean;
  rawUrl?: string;
};

export type GistSnapshot = {
  id: string;
  htmlUrl?: string;
  files: Record<string, GistFile>;
};

export type GistApi = {
  create: (content: string) => Promise<GistSnapshot>;
  update: (gistId: string, content: string) => Promise<GistSnapshot>;
  get: (gistId: string) => Promise<GistSnapshot>;
};
