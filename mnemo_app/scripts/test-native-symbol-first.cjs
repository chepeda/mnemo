const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "../src/components/mode1/MnemonicListEditor.tsx"),
  "utf8"
);

// Only native views with a human-readable description reverse their layout.
assert.match(
  source,
  /compactNative && !isCodeSubtype && Boolean\(valueDescription\) && styles\.nativeSymbolFirst/
);
assert.match(
  source,
  /nativeSymbolFirst:\s*\{\s*flexDirection:\s*"row-reverse",\s*justifyContent:\s*"flex-end"\s*\}/
);
assert.match(source, /const compactNative = Platform\.OS !== "web" && width < 600;/);

// Code/IT commands retain their original label-then-command rendering.
assert.match(source, /isCodeSubtype \? \(/);
assert.match(source, /styles\.bashMeaning/);
assert.match(source, /styles\.bashCommand/);

console.log("OK: Native symbols precede captions; web and IT symbol ordering unchanged.");
