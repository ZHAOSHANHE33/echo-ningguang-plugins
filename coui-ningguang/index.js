// COUI 凝光 —— EchoMusic 凝光视效主题
// 深浅两套配色 + 背景流动光斑 + 播放栏凝光光效 + 封面取色 + 多项可调设置。
// 装饰层全部用 inline style + Web Animations API 绘制，不依赖注入的全局 CSS。

const THEME_ID = "ningguang";

// ---------------------------------------------------------------------------
// 工具：颜色
// ---------------------------------------------------------------------------
const hexToRgb = (hex, alpha) => {
  const value = String(hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  const n = parseInt(value, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const hexToHsl = (hex) => {
  const v = String(hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(v)) return { h: 0, s: 0, l: 0 };
  const n = parseInt(v, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
};

const hslToHex = (h, s, l) => {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`;
};

// HSL 平滑过渡（返回取消函数）
const animateColor = (from, to, duration, onUpdate) => {
  const f = hexToHsl(from);
  const t = hexToHsl(to);
  let dh = t.h - f.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const start = performance.now();
  let raf = 0;
  let cancelled = false;
  const step = (now) => {
    if (cancelled) return;
    const k = Math.min(1, (now - start) / duration);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    onUpdate(hslToHex(f.h + dh * e, f.s + (t.s - f.s) * e, f.l + (t.l - f.l) * e));
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
  };
};

const clampGlow = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0.8;
  return Math.max(0, Math.min(1, n / 100));
};

// ---------------------------------------------------------------------------
// 封面主色提取
// ---------------------------------------------------------------------------
const dominantColor = (data) => {
  const buckets = new Map();
  let bestKey = -1;
  let bestCount = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (l < 32 || l > 224) continue; // 排除过暗/过亮边缘像素
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const count = (buckets.get(key) || 0) + 1;
    buckets.set(key, count);
    if (count > bestCount) {
      bestCount = count;
      bestKey = key;
    }
  }
  if (bestKey < 0) {
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
    if (!n) return null;
    const avg = [r, g, b].map((v) => Math.round(v / n));
    return `#${avg.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }
  const r = ((bestKey >> 8) & 15) << 4;
  const g = ((bestKey >> 4) & 15) << 4;
  const b = (bestKey & 15) << 4;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const extractCoverColor = (url) => {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const done = (c) => {
      if (!settled) {
        settled = true;
        resolve(c);
      }
    };
    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const c = canvas.getContext("2d", { willReadFrequently: true });
        if (!c) return done(null);
        c.drawImage(img, 0, 0, size, size);
        done(dominantColor(c.getImageData(0, 0, size, size).data));
      } catch (err) {
        done(null); // 跨域污染或读取失败
      }
    };
    img.onerror = () => done(null);
    img.src = url;
  });
};

// ---------------------------------------------------------------------------
// 主题预览海报（内联 SVG）
// ---------------------------------------------------------------------------
const previewDataUrl = (dark) => {
  const bg = dark ? "#0b0d12" : "#eef1f8";
  const a = dark ? "#8ab4ff" : "#4f6ef7";
  const b = dark ? "#b78cff" : "#7ac4ff";
  const rim = dark ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.9)";
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'>` +
    `<defs>` +
    `<radialGradient id='g1' cx='22%' cy='28%' r='75%'>` +
    `<stop offset='0%' stop-color='${a}' stop-opacity='.9'/><stop offset='100%' stop-color='${a}' stop-opacity='0'/>` +
    `</radialGradient>` +
    `<radialGradient id='g2' cx='80%' cy='72%' r='75%'>` +
    `<stop offset='0%' stop-color='${b}' stop-opacity='.85'/><stop offset='100%' stop-color='${b}' stop-opacity='0'/>` +
    `</radialGradient>` +
    `</defs>` +
    `<rect width='320' height='180' fill='${bg}'/>` +
    `<rect width='320' height='180' fill='url(#g1)'/>` +
    `<rect width='320' height='180' fill='url(#g2)'/>` +
    `<rect x='44' y='122' width='232' height='40' rx='20' fill='rgba(255,255,255,0.08)' stroke='${rim}' stroke-width='1.5'/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

// ---------------------------------------------------------------------------
// 深浅配色
// ---------------------------------------------------------------------------
const light = {
  tokens: {
    shell: "#eef1f8",
    main: "#f7f9fd",
    text: "#1b2233",
    secondary: "#5a6478",
    card: "#ffffff",
    elevated: "#ffffff",
    border: "#dfe4ee",
  },
  accent: "#4f6ef7",
  background: {
    gradient: "linear-gradient(160deg, #f3f6fc 0%, #eef1f8 45%, #f0f4fb 100%)",
  },
};

const dark = {
  tokens: {
    shell: "#0b0d12",
    main: "#12151d",
    text: "#f2f5fb",
    secondary: "#aeb8cc",
    card: "#1a1f2a",
    elevated: "#1f2533",
    border: "#2a3140",
  },
  accent: "#8ab4ff",
  background: {
    gradient: "linear-gradient(160deg, #0a0d15 0%, #101522 45%, #0d1120 100%)",
  },
};

// 背景光斑预设（5 档，按 orbCount 取前 N 个）
const ORB_PRESETS = [
  { c: 0, width: 44, height: 44, left: "-12vw", top: "-16vh", dx: "18%", dy: "14%", dur: 30000 },
  { c: 1, width: 40, height: 40, right: "-10vw", top: "-12vh", dx: "-15%", dy: "20%", dur: 36000 },
  { c: 2, width: 48, height: 42, right: "8vw", bottom: "-18vh", dx: "12%", dy: "-16%", dur: 42000 },
  { c: 0, width: 30, height: 30, left: "32vw", top: "8vh", dx: "-10%", dy: "12%", dur: 26000 },
  { c: 1, width: 36, height: 32, left: "58vw", top: "30vh", dx: "14%", dy: "-10%", dur: 34000 },
];

const orbEl = (color, glow, pos, blur, key) =>
  ["span", {
    key,
    "data-orb": "",
    "data-dx": pos.dx,
    "data-dy": pos.dy,
    "data-dur": pos.dur,
    "aria-hidden": "true",
    style: {
      position: "absolute",
      borderRadius: "50%",
      filter: `blur(${blur}px)`,
      mixBlendMode: pos.blend,
      opacity: glow,
      background: `radial-gradient(circle, ${color}, transparent 68%)`,
      width: pos.width,
      height: pos.height,
      left: pos.left,
      top: pos.top,
      right: pos.right,
      bottom: pos.bottom,
    },
  }];

const startOrbAnimations = (root, speedFactor) => {
  if (!root || !root.querySelectorAll) return [];
  const nodes = root.querySelectorAll("[data-orb]");
  return Array.from(nodes).map((el) => {
    const dx = el.dataset.dx || "0";
    const dy = el.dataset.dy || "0";
    const dur = (Number(el.dataset.dur) || 30000) / speedFactor;
    return el.animate(
      [
        { transform: "translate(0, 0) scale(1)" },
        { transform: `translate(${dx}, ${dy}) scale(1.12)` },
      ],
      { duration: dur, iterations: Infinity, direction: "alternate", easing: "ease-in-out" },
    );
  });
};

// ---------------------------------------------------------------------------
// 封面取色状态（activate 中初始化，装饰组件共享）
// ---------------------------------------------------------------------------
let snapshotDispose = null;
let coverColorState = null;

function initCoverColor(ctx) {
  coverColorState = ctx.vue.ref(null);
  let lastUrl = null;
  const handle = (snapshot) => {
    const url = snapshot?.playback?.coverUrl;
    if (!url || url === lastUrl) return;
    lastUrl = url;
    extractCoverColor(url).then((color) => {
      if (color) coverColorState.value = color;
    });
  };
  snapshotDispose = ctx.nowPlaying.onSnapshot(handle);
  ctx.nowPlaying.getSnapshot().then(handle).catch(() => undefined);
}

// 派生凝光基色与协调色（跟随封面主色或主题色）
function useGlowPalette(ctx, theme, coverColorRef) {
  const { computed, onBeforeUnmount, ref, watch } = ctx.vue;

  const target = computed(() => {
    const useCover = Boolean(theme.settings.value?.coverColor);
    const cover = coverColorRef?.value;
    if (useCover && cover) return cover;
    return theme.accentColor.value || (theme.isDark.value ? "#8ab4ff" : "#4f6ef7");
  });

  const display = ref(target.value);
  let cancelTransition = null;

  watch(target, (next, prev) => {
    if (!prev || next === prev || !display.value) return;
    cancelTransition?.();
    cancelTransition = animateColor(display.value, next, 600, (c) => {
      display.value = c;
    });
  });
  onBeforeUnmount(() => cancelTransition?.());

  const colors = computed(() => {
    const base = display.value;
    const hsl = hexToHsl(base);
    const dark = theme.isDark.value;
    // 浅色底需要更浓、更饱和的凝光色才看得见：不提亮反而压暗、饱和度拉高
    const lift = dark ? 10 : -8;
    const sat = dark ? 12 : 24;
    return [
      hslToHex(hsl.h, Math.min(100, hsl.s + sat), Math.max(18, Math.min(92, hsl.l + lift))),
      hslToHex((hsl.h + 45) % 360, Math.min(100, hsl.s + sat), Math.max(18, hsl.l + lift)),
      hslToHex((hsl.h - 35 + 360) % 360, Math.min(100, hsl.s + sat), Math.max(18, hsl.l + lift)),
    ];
  });

  return { display, colors };
}

// ---------------------------------------------------------------------------
// 装饰组件：背景流动光斑
// ---------------------------------------------------------------------------
function createBackgroundDecoration(ctx, coverColorRef) {
  const { computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch } =
    ctx.vue;

  return defineComponent({
    name: "CouiNingguangBackground",
    setup() {
      const theme = ctx.theme.useTheme();
      const root = ref(null);
      const { colors } = useGlowPalette(ctx, theme, coverColorRef);
      let animations = [];

      const palette = computed(() => {
        const s = theme.settings.value || {};
        const dark = theme.isDark.value;
        const glowKey = dark ? "glowDark" : "glowLight";
        return {
          glow: clampGlow(s[glowKey]),
          count: Math.max(1, Math.min(5, Math.round(Number(s.orbCount ?? 3)))),
          size: Math.max(0.6, Math.min(1.5, Number(s.orbSize ?? 100) / 100)),
          speed: Math.max(0.3, Math.min(3, Number(s.orbSpeed ?? 100) / 100)),
          blend: dark ? "screen" : "multiply",
          blur: dark ? 64 : 30,
        };
      });

      const lowMotion = computed(() => Boolean(theme.settings.value?.lowMotion));

      const sync = () => {
        const playing = theme.motionEnabled.value && !lowMotion.value;
        animations.forEach((a) => (playing ? a.play() : a.pause()));
      };

      const rebuild = () => {
        animations.forEach((a) => a.cancel());
        animations = startOrbAnimations(root.value, palette.value.speed);
        sync();
      };

      onMounted(() => rebuild());
      watch(theme.motionEnabled, sync);
      watch(lowMotion, sync);
      watch(
        () => [theme.settings.value?.orbCount, theme.settings.value?.orbSpeed],
        () => nextTick(rebuild),
      );
      onBeforeUnmount(() => {
        animations.forEach((a) => a.cancel());
        animations = [];
      });

      return () => {
        const p = palette.value;
        const list = ORB_PRESETS.slice(0, p.count);
        return h(
          "div",
          {
            ref: root,
            "aria-hidden": "true",
            style: {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              overflow: "hidden",
              pointerEvents: "none",
            },
          },
          list.map((preset, i) => {
            const base = colors.value[preset.c];
            const alpha = p.blend === "screen" ? 0.5 : p.blend === "multiply" ? 0.58 : 0.5;
            return h(
              ...orbEl(
                hexToRgb(base, alpha) || base,
                p.glow,
                {
                  width: `${Math.round(preset.width * p.size)}vw`,
                  height: `${Math.round(preset.height * p.size)}vh`,
                  left: preset.left,
                  top: preset.top,
                  right: preset.right,
                  bottom: preset.bottom,
                  blend: p.blend,
                  dx: preset.dx,
                  dy: preset.dy,
                  dur: preset.dur,
                },
                p.blur,
                `orb-${i}`,
              ),
            );
          }),
        );
      };
    },
  });
}

// ---------------------------------------------------------------------------
// 装饰组件：播放栏凝光光效
// ---------------------------------------------------------------------------
function createPlayerDecoration(ctx, coverColorRef) {
  const { computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch } =
    ctx.vue;

  return defineComponent({
    name: "CouiNingguangPlayer",
    setup() {
      const theme = ctx.theme.useTheme();
      const root = ref(null);
      const { colors } = useGlowPalette(ctx, theme, coverColorRef);
      let animations = [];

      const palette = computed(() => {
        const s = theme.settings.value || {};
        const dark = theme.isDark.value;
        const glowKey = dark ? "glowDark" : "glowLight";
        const accent = colors.value[0];
        const accentGlow = hexToRgb(accent, dark ? 0.28 : 0.5) || "rgba(138,180,255,0.28)";
        return {
          a: hexToRgb(colors.value[0], dark ? 0.65 : 0.72) || "rgba(138,180,255,0.65)",
          b: hexToRgb(colors.value[1], dark ? 0.6 : 0.66) || "rgba(183,140,255,0.6)",
          glow: clampGlow(s[glowKey]),
          sheen: Boolean(s.sheen),
          sheenSpeed: Math.max(0.3, Math.min(3, Number(s.sheenSpeed ?? 100) / 100)),
          blend: dark ? "screen" : "multiply",
          // 浅色底白扫光等于隐形，换成彩色高光才看得见
          sheenColor: dark
            ? "rgba(255,255,255,0.32)"
            : hexToRgb(colors.value[0], 0.5) || "rgba(79,110,247,0.5)",
          outerShadow: dark
            ? `0 20px 48px rgba(0,0,0,0.6), 0 6px 18px rgba(0,0,0,0.42), 0 0 34px ${accentGlow}, 0 0 64px ${hexToRgb(colors.value[1], 0.18)}`
            : `0 20px 42px rgba(27,34,51,0.28), 0 6px 16px rgba(27,34,51,0.14), 0 0 30px ${accentGlow}, 0 0 56px ${hexToRgb(colors.value[1], 0.3)}`,
          innerShadow: dark
            ? `inset 0 1px 0 rgba(255,255,255,0.18), inset 0 -1px 0 rgba(0,0,0,0.22), inset 0 0 24px rgba(255,255,255,0.06)`
            : `inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(27,34,51,0.10), inset 0 0 20px ${hexToRgb(accent, 0.20) || "rgba(79,110,247,0.20)"}`,
        };
      });

      const lowMotion = computed(() => Boolean(theme.settings.value?.lowMotion));

      const sync = () => {
        const playing = theme.motionEnabled.value && !lowMotion.value;
        animations.forEach((a) => (playing ? a.play() : a.pause()));
      };

      const rebuild = () => {
        animations.forEach((a) => a.cancel());
        animations = [];
        if (!root.value) return;
        animations = startOrbAnimations(root.value, 1);
        const sheen = root.value.querySelector("[data-sheen]");
        if (sheen) {
          const dur = 7000 / palette.value.sheenSpeed;
          animations.push(
            sheen.animate(
              [{ transform: "translateX(-120%)" }, { transform: "translateX(360%)" }],
              { duration: dur, iterations: Infinity, easing: "ease-in-out" },
            ),
          );
        }
        sync();
      };

      onMounted(() => rebuild());
      watch(theme.motionEnabled, sync);
      watch(lowMotion, sync);
      watch(
        () => [theme.settings.value?.sheenSpeed],
        () => nextTick(rebuild),
      );
      onBeforeUnmount(() => {
        animations.forEach((a) => a.cancel());
        animations = [];
      });

      return () => {
        const p = palette.value;
        return h(
          "div",
          {
            ref: root,
            "aria-hidden": "true",
            style: {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              boxShadow: p.outerShadow,
            },
          },
          [
            h(
              "div",
              {
                style: {
                  position: "absolute",
                  inset: 0,
                  overflow: "hidden",
                  boxShadow: p.innerShadow,
                },
              },
              [
                h(...orbEl(p.a, p.glow, { width: "60%", height: "220%", left: "-20%", top: "-60%", blend: p.blend, dx: "10%", dy: "6%", dur: 20000 }, 40)),
                h(...orbEl(p.b, p.glow, { width: "55%", height: "240%", right: "-15%", bottom: "-80%", blend: p.blend, dx: "-8%", dy: "-6%", dur: 24000 }, 40)),
                p.sheen
                  ? h("span", {
                      "data-sheen": "",
                      style: {
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: "40%",
                        opacity: p.glow,
                        background: `linear-gradient(90deg, transparent, ${p.sheenColor}, transparent)`,
                      },
                    })
                  : null,
              ],
            ),
          ],
        );
      };
    },
  });
}

// ---------------------------------------------------------------------------
// 主题专属设置
// ---------------------------------------------------------------------------
function createSettingsComponent(ctx) {
  const { computed, defineAsyncComponent, defineComponent, h } = ctx.vue;
  const Slider = defineAsyncComponent(ctx.ui.components.Slider);
  const Switch = defineAsyncComponent(ctx.ui.components.Switch);

  const rowStyle = { display: "flex", flexDirection: "column", gap: "8px" };
  const sectionStyle = { display: "flex", flexDirection: "column", gap: "14px" };
  const titleStyle = { fontSize: "13px", fontWeight: 600, opacity: 0.9 };
  const labelStyle = { fontSize: "13px" };
  const hintStyle = { fontSize: "11px", opacity: 0.55, lineHeight: 1.5 };

  return defineComponent({
    name: "CouiNingguangSettings",
    setup() {
      const theme = ctx.theme.useTheme();
      const s = computed(() => theme.settings.value || {});
      const patch = (p) => theme.updateSettings(p);

      const slider = (label, key, min, max, step, suffix = "") =>
        h("div", { style: rowStyle }, [
          h("label", { style: labelStyle }, `${label} ${s.value[key] ?? min}${suffix}`),
          h(Slider, {
            min,
            max,
            step,
            modelValue: Number(s.value[key] ?? min),
            "onUpdate:modelValue": (v) => patch({ [key]: Number(v) }),
          }),
        ]);

      const toggle = (label, key, hint = "") =>
        h("div", { style: rowStyle }, [
          h("label", { style: labelStyle }, label),
          h(Switch, {
            modelValue: Boolean(s.value[key]),
            "onUpdate:modelValue": (v) => patch({ [key]: Boolean(v) }),
          }),
          hint ? h("small", { style: hintStyle }, hint) : null,
        ]);

      const section = (title, children) =>
        h("div", { style: sectionStyle }, [h("div", { style: titleStyle }, title), ...children]);

      return () =>
        h("div", { style: { display: "flex", flexDirection: "column", gap: "20px" } }, [
          section("凝光强度", [
            slider("深色", "glowDark", 0, 100, 5, "%"),
            slider("浅色", "glowLight", 0, 100, 5, "%"),
          ]),
          section("封面取色", [
            toggle("跟随封面主色", "coverColor", "凝光颜色自动跟随当前播放歌曲的封面主色，切歌时平滑过渡。"),
          ]),
          section("光斑", [
            slider("数量", "orbCount", 1, 5, 1, " 个"),
            slider("大小", "orbSize", 60, 150, 10, "%"),
            slider("飘动速度", "orbSpeed", 30, 300, 10, "%"),
          ]),
          section("播放栏", [
            toggle("扫光", "sheen", "单独开关播放栏那道缓缓扫过的光。"),
            slider("扫光速度", "sheenSpeed", 30, 300, 10, "%"),
          ]),
          section("动态", [
            toggle("低动态模式", "lowMotion", "停用光斑漂移与扫光动画，更省电省性能。"),
          ]),
        ]);
    },
  });
}

// ---------------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------------
export async function activate(ctx) {
  initCoverColor(ctx);

  ctx.theme.register({
    id: THEME_ID,
    title: "COUI 凝光",
    type: "dynamic",
    defaultMode: "system",
    description: "凝光视效主题：背景流动光斑、播放栏轮廓光与扫光，可跟随封面取色。",
    preview: previewDataUrl(true),
    variants: { light, dark },
    settings: {
      defaults: {
        glowDark: 80,
        glowLight: 55,
        coverColor: true,
        orbCount: 3,
        orbSize: 100,
        orbSpeed: 100,
        sheen: true,
        sheenSpeed: 100,
        lowMotion: false,
      },
      validate: (values) => {
        const inRange = (v, min, max) => {
          const n = Number(v);
          return Number.isFinite(n) && n >= min && n <= max;
        };
        return (
          inRange(values?.glowDark, 0, 100) &&
          inRange(values?.glowLight, 0, 100) &&
          inRange(values?.orbCount, 1, 5) &&
          inRange(values?.orbSize, 60, 150) &&
          inRange(values?.orbSpeed, 30, 300) &&
          inRange(values?.sheenSpeed, 30, 300) &&
          typeof values?.coverColor === "boolean" &&
          typeof values?.sheen === "boolean" &&
          typeof values?.lowMotion === "boolean"
        );
      },
      component: createSettingsComponent(ctx),
    },
    decorations: {
      background: createBackgroundDecoration(ctx, coverColorState),
      player: createPlayerDecoration(ctx, coverColorState),
    },
  });
}

export async function deactivate(ctx) {
  snapshotDispose?.();
  snapshotDispose = null;
  coverColorState = null;
}
