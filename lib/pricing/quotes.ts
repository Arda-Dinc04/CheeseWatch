import type { CheeseSlug } from "@/lib/types";

const lines: Record<CheeseSlug, { up: string[]; down: string[]; flat: string[] }> = {
  "cheddar-block": {
    up: ["Block cheddar is on a tear.", "Wisconsin is winning today.", "Big Cheese is back."],
    down: ["Block cheddar slipping — discount nachos incoming.", "Cheddar bears in control."],
    flat: ["Block cheddar holds the line.", "Cheddar: stable. Reliable. Cheddar."],
  },
  "cheddar-barrel": {
    up: ["Barrel cheddar surging — somewhere a Kraft Single trembles.", "Processed cheese demand is real."],
    down: ["Barrels rolling downhill.", "Slice prices easing."],
    flat: ["Barrels parked.", "Barrel cheddar refuses to budge."],
  },
  "process-american": {
    up: ["Process loaf pricing up — diner grilled cheese feels it.", "The five-pound loaf is commanding respect."],
    down: ["Process American easing — lunchtime wins.", "Loaf cheddar softening."],
    flat: ["Process American cruising.", "Yellow squares, steady prices."],
  },
  mozzarella: {
    up: ["Mozz up — bad news for pizza margins.", "Pizza-flation incoming."],
    down: ["Mozz cooling off. Friday slice night is on.", "Pizzerias breathing easier."],
    flat: ["Mozz holding steady. Pizza is safe.", "Mozzarella in cruise control."],
  },
  swiss: {
    up: ["Swiss marching — the eyes approve.", "Emmental vibes, American spread."],
    down: ["Swiss stepping back — slicers celebrate.", "Holey cheese, lighter checks."],
    flat: ["Swiss flat as a rind.", "Swiss doing Swiss things."],
  },
  "monterey-jack": {
    up: ["Jack's on a run — melt season never ends.", "Monterey Jack flexing."],
    down: ["Jack giving ground — quesadilla night is cheaper.", "Mild melter markdowns."],
    flat: ["Jack parked in neutral.", "Monterey Jack: predictably creamy."],
  },
  muenster: {
    up: ["Muenster firming — orange rind tax rising.", "Deli counter alert: Muenster up."],
    down: ["Muenster melting down (price, not texture).", "Muenster buyers catch a break."],
    flat: ["Muenster unmoved.", "American Muenster: steady as the rind."],
  },
  provolone: {
    up: ["Provolone climbing — hoagies brace.", "Pear-shaped pricing, round numbers."],
    down: ["Provolone easing — sandwich shops smile.", "Provolone yields."],
    flat: ["Provolone on cruise.", "Deli provolone: no drama."],
  },
  "sharp-cheddar": {
    up: ["Sharp cheddar biting back — age has a price.", "Retail sharpness costs more today."],
    down: ["Sharp cheddar softening — snackers win.", "Aged flavor, younger prices."],
    flat: ["Sharp cheddar holding edge.", "Retail sharp: flat but still bold."],
  },
  "american-singles": {
    up: ["Singles up — lunchbox inflation is real.", "Plastic-wrapped premium."],
    down: ["Singles sliding — stack freely.", "Processed slice sale season."],
    flat: ["Singles unchanged — childhood stable.", "The blue label holds."],
  },
  "string-mozzarella": {
    up: ["String cheese stretching higher.", "Snack cheese gets serious."],
    down: ["String mozz unwinding — peel with joy.", "Lunchbox cheese eases."],
    flat: ["String cheese: same pull, same price.", "Snack sticks steady."],
  },
  "grated-parmesan": {
    up: ["Shaker Parm up — pasta night premium.", "Green can, bigger tab."],
    down: ["Grated Parm pulling back — shake freely.", "Canister cheese on sale."],
    flat: ["Grated Parm: shelf-stable and price-stable.", "The shaker holds."],
  },
  "cottage-cheese": {
    up: ["Cottage cheese trending up — TikTok tax?", "High-protein curds, higher tag."],
    down: ["Cottage cooling — bowl season budget.", "Curds get cheaper."],
    flat: ["Cottage cheese calm.", "Tub life, flat price."],
  },
  "cream-cheese": {
    up: ["Cream cheese firm — bagels feel it.", "Schmear inflation alert."],
    down: ["Cream cheese easing — brunch wins.", "Spread the savings."],
    flat: ["Cream cheese steady.", "Philadelphia mood: unchanged."],
  },
  ricotta: {
    up: ["Ricotta rising — lasagna layers cost more.", "Whey cheese, heavyweight prices."],
    down: ["Ricotta relaxing — cannoli budget improves.", "Recooked curds, lower checks."],
    flat: ["Ricotta flat as a layer.", "Ricotta: filling in the gaps, not the bill."],
  },
  feta: {
    up: ["Feta firming — salad season stings.", "Brined and pricey."],
    down: ["Feta easing — crumble freely.", "Greek salad on sale."],
    flat: ["Feta holding the brine line.", "Crumbly, consistent."],
  },
};

/** Stable pick so SSR and hydration match (never use Math.random() here). */
function pickQuote(candidates: string[], seed: string): string {
  if (candidates.length === 0) return "";
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = Math.abs(h) % candidates.length;
  return candidates[idx]!;
}

export function quoteFor(slug: CheeseSlug, deltaPct: number): string {
  const bucket = deltaPct > 0.005 ? "up" : deltaPct < -0.005 ? "down" : "flat";
  const set = lines[slug]?.[bucket] ?? lines["cheddar-block"][bucket];
  return pickQuote(set, `${slug}:${bucket}`);
}
