export const templates = [
  { id: "classic-ivory", name: "Classic Ivory" },
  { id: "botanical-sage", name: "Botanical Sage" },
  { id: "warm-minimal", name: "Warm Minimal" },
] as const;
export type Template = (typeof templates)[number]["id"];
export type Size = 10 | 9.5 | 9;
export const sample = {
  name: "Eleanor Vance",
  dates: "1938 - 2026",
  dedication: "In Loving Memory",
  service: "Saturday, May 16, 2026\nWillow Creek Chapel",
  orderOfService: `Prelude
Piano by Claire Vance

Welcome and opening prayer
Rev. James Bell

Reading
Psalm 23, read by Daniel Vance

Memories of Eleanor
Her children, Louise and Peter

Hymn
Amazing Grace

Closing blessing
Rev. James Bell

Recessional
Piano by Claire Vance`,
  obituary: `Eleanor Vance was born in 1938 in Cedar Falls, Iowa, the eldest of three sisters. She met her husband, Thomas, at a Saturday dance in the town hall. They raised two children, Louise and Peter, in the little white house on Orchard Road.

For thirty years Eleanor worked at the public library. She knew which children liked stories about horses and which would read anything with a map at the front.

At home she grew sweet peas along the fence and kept a place at the kitchen table for anyone who stopped by. Each autumn she put up jars of pear preserves, carefully labeled in her small, neat hand.

Eleanor died peacefully at home in May 2026. She is survived by her children, her sisters Ruth and Mary, and four grandchildren.`,
  acknowledgements: `The family of Eleanor Vance thanks you for your kindness, your prayers, and the memories you have shared with us.`,
  poem: `The sweet peas climb the garden wall,\nThe kettle sings at half past three.\nI sit beside the open door\nAnd keep your chair beside me.`,
  reception:
    "Please join us for refreshments in the chapel hall immediately following the service.",
};
export type Program = typeof sample;
export const emptyProgram = Object.fromEntries(
  Object.keys(sample).map((key) => [key, ""]),
) as Program;
