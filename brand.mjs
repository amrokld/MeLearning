import sharp from "sharp";
import { writeFileSync as save } from "node:fs";
// Seed adjusts center fold. Shoulders at 29 and 71, stems inset for circular masks.
const seed = 731;
function mark(d, color = "#00685C", width = 100, label = "") {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    width +
    ' 100"><rect width="100%" height="100%" fill="' +
    color +
    '"/><path d="' +
    d +
    '" fill="none" stroke="#FAF7F0" stroke-width="13" stroke-linejoin="round"/>' +
    label +
    "</svg>"
  );
}
let paths = [
  "M23 76L29 28L50 " + (52 + (seed % 6)) + "L71 28L77 76",
  "M24 27V66L50 75L76 66V27L50 36V75",
  "M24 73V29H76V65H46Z",
];
let svg = mark(paths[0]);
save("public/mark.svg", svg);
save("mono.svg", mark(paths[0], "black"));
save(
  "wordmark.svg",
  mark(
    paths[0],
    undefined,
    395,
    '<text x="100" y="65" font-family="system-ui,sans-serif" font-weight="650" font-size="44" fill="white">MeLearning</text>',
  ),
);
save(
  "concepts.html",
  paths
    .map(
      (p) =>
        '<div style="width:160px">' +
        mark(p) +
        '</div><div style="width:24px">' +
        mark(p) +
        "</div>",
    )
    .join(""),
);
for (let n of [180, 192, 512])
  for (let suffix of n === 180 ? [""] : ["", "-mask"])
    await sharp(Buffer.from(svg))
      .resize(n, n)
      .png()
      .toFile("public/" + n + suffix + ".png");
