import * as T from "three/webgpu";

// The weaver's pattern is an interpretation. The pair of winged figures and
// floral border are shared by the veil and the innermost linen, never the gate.
function embroidery(c: CanvasRenderingContext2D) {
  const ink = "#292043",
    scarlet = "#ac2b34",
    cream = "#f5d5a3",
    ochre = "#df9553",
    violet = "#653469",
    blue = "#204071";
  c.lineJoin = "round";
  c.lineCap = "round";
  const shape = (d: string, fill: string, line = cream, width = 2) => {
    const path = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(path);
  };
  function rosette(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.scale(r / 17, r / 17);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      shape("M0 0 Q-7 -8 0 -17 Q7 -8 0 0", i % 2 ? scarlet : violet, cream, 1);
    }
    shape("M-4 0a4 4 0 1 1 8 0a4 4 0 1 1 -8 0", ochre, cream, 1);
    c.restore();
  }
  c.fillStyle = blue;
  c.fillRect(0, 0, 512, 512);
  shape("M0 220 L220 0H292L512 220V292L292 512H220L0 292Z", violet, ochre, 4);
  shape("M256 34L478 256L256 478L34 256Z", ink, cream, 3);
  for (let k = 0; k < 4; k++) {
    c.save();
    c.translate(256, 256);
    c.rotate((k * Math.PI) / 2);
    c.translate(-256, -256);
    shape("M0 0H512V24H0Z", scarlet, ochre, 3);
    for (let i = 0; i < 512; i += 32) {
      c.save();
      c.translate(i, 0);
      shape("M0 12L16 3L32 12L16 21Z", blue, cream, 1.5);
      c.fillStyle = ochre;
      c.fillRect(14, 10, 4, 4);
      c.restore();
    }
    shape("M26 38H486M28 32H484", "", cream, 1.5);
    rosette(84, 84, 36);
    rosette(256, 81, 20);
    c.restore();
  }
  for (const sign of [1, -1]) {
    c.save();
    if (sign === -1) {
      c.translate(512, 0);
      c.scale(-1, 1);
    }
    // Long flight feathers, arched over each head.
    shape(
      "M161 289 C119 219 130 128 250 115 Q229 134 229 147 Q156 184 184 277Z",
      scarlet,
      cream,
      3,
    );
    for (let j = 0; j < 9; j++) {
      const x = 146 + 1.35 * j * j,
        y = 237 - 11 * j;
      const d = "M" + x + " " + y + "l-4 -14q11 -7 33 -12q-14 7 -29 26Z";
      shape(d, j % 2 ? blue : ochre, cream, 1.3);
    }
    shape("M194 274 C154 240 126 230 105 165 Q93 228 153 288Z", blue);
    for (let j = 0; j < 5; j++) {
      const x = 104 + 7 * j,
        y = 184 + 17 * j;
      shape("M" + x + " " + y + "q10 23 36 36", "", ochre, 2);
    }
    // Folded paws, back and tail of a recumbent winged guardian.
    shape(
      "M166 310 C100 322 71 262 95 249 Q111 247 106 264 Q93 268 94 256",
      "",
      ochre,
      5,
    );
    shape(
      "M139 286 Q158 259 194 280 L204 236 L227 244 Q208 280 218 311 L242 322 Q250 326 246 331 L154 331 Q123 327 139 286Z",
      ochre,
      cream,
      3,
    );
    shape(
      "M149 318 Q127 285 164 282 Q192 283 177 311 L208 321 L189 329 L172 323 L143 326",
      scarlet,
      ink,
      3,
    );
    shape("M199 288 L207 318 L238 328 M183 290 L193 316 L220 329", "", ink, 2);
    // Profile and striped headdress.
    shape(
      "M191 246 L199 205 L221 197 L229 210 L229 221 L237 229 L230 232 L228 246 L218 248 L208 259Z",
      cream,
      ink,
    );
    shape(
      "M222 203 Q188 192 201 237 L183 265 L161 254 Q181 239 177 212 Q193 168 229 198Z",
      blue,
    );
    for (let i = 0; i < 5; i++)
      shape("M" + (174 + i * 5) + " " + (254 - 6 * i) + "l12 7", "", ochre);
    shape("M217 219l9 -2l-5 5Z", ink, ink);
    shape("M221 238h9", "", scarlet, 1);
    shape("M184 254Q197 275 219 259L216 273Q192 279 178 263Z", scarlet, cream);
    shape("M119 339H256L249 346H123Z", ochre, cream, 1);
    c.restore();
  }
  rosette(256, 277, 22);
  rosette(256, 378, 22);
}

export function sanctuaryFinishes() {
  let seed = 313;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function make(kind: "cherubim" | "plating" | "hair") {
    const canvas = document.createElement("canvas");
    const n = (canvas.width = canvas.height = 512);
    const c = canvas.getContext("2d")!;
    const metal = kind === "plating";
    if (kind === "cherubim") embroidery(c);
    else {
      c.fillStyle = metal ? "#e9ad4d" : "#423129";
      c.fillRect(0, 0, n, n);
    }
    const image = c.getImageData(0, 0, n, n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const stripe =
          Math.sin(x * 0.23 + Math.sin(y * 0.019) * 0.9) +
          Math.sin(x * 0.7 + y * 0.012) +
          Math.cos(x * 1.51);
        // Beaten gold: overlapping hammer marks that repeat without a seam.
        const u = (x * Math.PI) / 256,
          v = (y * Math.PI) / 256;
        const beaten =
          Math.sin(u * 23 + 2.1 * Math.sin(v * 9)) *
            Math.cos(v * 21 + 1.9 * Math.cos(u * 11)) +
          0.7 *
            Math.sin(u * 41 + 1.7 * Math.cos(v * 17)) *
            Math.sin(v * 37 + 1.4 * Math.sin(u * 19));
        const worn =
          Math.sin(u * 3 + Math.sin(v * 2)) * Math.cos(v * 2 + Math.sin(u));
        const light = metal
          ? 9 * beaten + 7 * worn + (random() - 0.5) * 9
          : ((x + y) % 2 ? 13 : -14) + (random() - 0.5) * 30;
        const index = 4 * (x + n * y);
        for (let k = 0; k < 3; k++) image.data[index + k] += light;
      }
    }
    c.putImageData(image, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map,
      roughness: metal ? 0.42 : 0.86,
      metalness: metal ? 0.72 : 0,
      side: metal ? T.FrontSide : T.DoubleSide,
      bumpMap: map,
      bumpScale: metal ? 0.012 : 0.005,
    });
  }
  return {
    cherubim: make("cherubim"),
    plating: make("plating"),
    hair: make("hair"),
  };
}
