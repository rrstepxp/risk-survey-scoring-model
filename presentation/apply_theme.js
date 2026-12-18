// Writes the deck's theme colors and fonts into ppt/theme/theme1.xml.
// pptxgenjs can't set theme colors itself, so this runs right after writeFile().
const fs = require("fs");
const JSZip = require("jszip");

async function applyTheme(file, THEME) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const themes = Object.keys(zip.files).filter(f => /^ppt\/theme\/theme\d+\.xml$/.test(f));
  for (const t of themes) {
    let xml = await zip.file(t).async("string");
    for (const [slot, hex] of Object.entries(THEME.colors)) {
      const re = new RegExp(`<a:${slot}>[\\s\\S]*?</a:${slot}>`);
      xml = xml.replace(re, `<a:${slot}><a:srgbClr val="${hex}"/></a:${slot}>`);
    }
    xml = xml.replace(/(<a:majorFont>\s*<a:latin typeface=")[^"]*"/, `$1${THEME.headFontFace}"`)
             .replace(/(<a:minorFont>\s*<a:latin typeface=")[^"]*"/, `$1${THEME.bodyFontFace}"`)
             .replace(/(<a:clrScheme name=")[^"]*"/, `$1${THEME.name}"`);
    zip.file(t, xml);
  }
  for (const [name, entry] of Object.entries(zip.files)) if (entry.dir) delete zip.files[name];
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
module.exports = { applyTheme };
