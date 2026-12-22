// Lightweight lookup — only id + tema, ~15 KB vs 261 KB for full examples.
// Use this where you only need to count/group examples by topic.
import rawData from "./databaze.json";
import cermatData from "./cermat-200.json";
import konstrukceData from "./konstrukce-interaktivni.json";
import doplnkyData from "./doplnky-uhly-souhrnne.json";

import { jeMimoTrenink } from "./mimo-trenink";

type Slim = { id: string; tema: string };
const db = rawData as { examples: Slim[] };
const cermat = cermatData as { examples: Slim[] };
const konstrukce = konstrukceData as { examples: Slim[] };
const doplnky = doplnkyData as { examples: Slim[] };

export const examplesIndex: Slim[] = [
  ...db.examples.map(({ id, tema }) => ({ id, tema })),
  ...cermat.examples.map(({ id, tema }) => ({ id, tema })),
  ...konstrukce.examples.map(({ id, tema }) => ({ id, tema })),
  ...doplnky.examples.map(({ id, tema }) => ({ id, tema })),
].filter((e) => !jeMimoTrenink(e.id));
