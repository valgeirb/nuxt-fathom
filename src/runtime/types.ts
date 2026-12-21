import type { LoadOptions } from "fathom-client";

export type Options = LoadOptions & {
  manual?: boolean;
};

export interface ModuleOptions {
  siteId: string;
  config?: Options;
}
