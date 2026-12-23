// Ghép khung mẫu (slide_head.js) + nội dung (slide_body.js) rồi xuất PPTX. Sau đó: python report/morph.py in.pptx out.pptx
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "slide_head.js"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "slide_body.js"), "utf8") +
  `\npres.writeFile({ fileName: path.join(__dirname, "_slides_raw.pptx") }).then(() => console.log("OK"));`;
new Function("require", "__dirname", src)(require, __dirname);
