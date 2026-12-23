import { core } from "./rw/core";
import { pages1 } from "./rw/pages1";
import { pages2 } from "./rw/pages2";
import { pages3 } from "./rw/pages3";

/** Kinyarwanda versions of the interface text, keyed by the English text.
 * Text without an entry is shown in English. Reviewed by a native speaker: no
 * (machine-assisted draft, see README). */
export const rw: Record<string, string> = { ...core, ...pages1, ...pages2, ...pages3 };
