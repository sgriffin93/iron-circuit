import { renameSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "dist-mobile");
const from = join(dir, "mobile.html");
const to = join(dir, "index.html");

if (!existsSync(from)) {
  throw new Error("Mobile build did not write dist-mobile/mobile.html");
}

renameSync(from, to);
