const { randomInt } = require("node:crypto");
const words = require("./words.json");

function generateSlug() {
  return Array.from(
    { length: 3 },
    () => words[randomInt(words.length)]
  ).join("-");
}

module.exports = generateSlug;