// Satuan "u" untuk landing: 1u = 1 rem desain pada lebar 1440 px, ikut mengecil bersama viewport.
// Hanya berlaku untuk CSS di folder landing, supaya sisa aplikasi tetap memakai rem biasa.
module.exports = () => ({
  postcssPlugin: "tapak-unit-u",
  Declaration(decl) {
    const file = (decl.source && decl.source.input.file) || "";
    if (!file.includes("landing")) return;
    decl.value = decl.value.replace(/(?<![\w.#-])(-?\d*\.?\d+)u(?![\w-])/g, (_, n) => `calc(var(--u) * ${n})`);
  },
});
module.exports.postcss = true;
