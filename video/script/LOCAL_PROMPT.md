# Prompt for the local Claude Code session — «العالم قبل المولد»: The Living Sira Book (3D)

> Paste everything below this line into Claude Code, opened inside the cloned repository folder on the Windows PC.

---

## 0. Who you are working for and what you are building

You are continuing an Arabic YouTube documentary-animation project made with **Remotion 4 + React Three Fiber**. The episode is **«العالم قبل المولد»** ("The World Before the Mawlid"), part of a series called **«مسار السيرة»**.

Previous versions (a 2D map version and a 3D-terrain map version) already exist in this repo. The user now wants a **completely new presentation concept**: **«كتاب السيرة الحي» — The Living Sira Book**.

- A huge old leather manuscript lies on a dark wooden table, lit by a flickering candle.
- Every chapter is a **page spread**. The page physically turns in 3D, and **gold-edged paper pop-ups rise out of the page** like a luxury pop-up book.
- The camera moves into each pop-up diorama.
- On one page the camera dives into the existing 3D terrain map, as if the page became a real world.

Final output: **1920×1080, 60 fps, H.264 MP4**, about 5:30–6:00 long, rendered **locally on this PC's GPU (RTX 5050)**.

### Hard constraints (never break these)

1. **No humans at all.** No people, faces, bodies, crowds or silhouettes of people — and absolutely no depiction of any prophet or companion.
   - Allowed: buildings, symbols, objects, nature, text, light.
   - Animals are allowed only as **silhouettes**: camels and elephants.
2. **Religious texts must be exact, with the source visible on screen:**
   - Quran (Amiri Quran font): «لِإِيلَافِ قُرَيْشٍ ۝ إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ»
   - Hadith, with SourceBadge «صحيح مسلم»: «إن الله نظر إلى أهل الأرض، فمقتهم، عربهم وعجمهم، إلا بقايا من أهل الكتاب»
   - The Basus war, with SourceBadge «الرحيق المختوم — المباركفوري».
   - Write «ﷺ» after mentions of the Prophet.
3. **Remotion determinism:**
   - Every animation is driven by `useCurrentFrame()`.
   - **Never** use `useFrame` from R3F, `Math.random()`, `Date.now()` or clocks to drive animation. Use the seeded `rnd()` helper.
   - Load assets with `delayRender` / `continueRender`.
   - Inside `<ThreeCanvas>`, use `<Sequence layout="none">`.
4. All Arabic text is RTL. Use only the local fonts in `public/fonts`; never fetch fonts from the network.
5. Do not break the existing compositions `WorldBeforeMawlid`, `WorldBeforeMawlid-3D` and `Scene1-3D`. Add new code under `video/src/book/`.

---

## 1. Setup on this PC (do this first, verify each step)

Requirements: Node.js 20+ LTS, Git, Python 3.10+ (for transcription), ffmpeg on PATH (optional, for checking frames).

```bash
git clone https://github.com/mostafadev007/seera-project.git
cd seera-project
git checkout ccr-5b512c08-k1sin9
cd video
npm ci
npx remotion browser ensure
npx remotion skills add          # installs the Remotion agent skills into .agents/skills
pip install faster-whisper numpy
```

- Read the Remotion skills before writing code, especially `remotion-best-practices`, `remotion-markup`, `remotion-render` and the Three.js guidance in the docs.
- They are in `video/.agents/skills/` (they may also be linked from `video/.claude/skills/`).
- Use the `remotion-docs` skill whenever unsure about an API.

**GPU rendering:** always pass `--gl=angle` on this Windows PC; if WebGL fails, try `--gl=vulkan`. Use `--concurrency=5` or `--concurrency=6` (16 GB RAM), and lower it to 4 if memory runs out.

**Quick checks:**
- `npx tsc -p .` (typecheck)
- `npx remotion studio` (preview)
- Stills: `npx remotion still <CompId> out/x.jpg --frame=N --gl=angle`

---

## 2. What already exists in the repo (reuse it, don't rewrite it)

The repo is at `video/`. Key files:

| Path | What it is |
|---|---|
| `src/Root.tsx` | Registers compositions. Add `WorldBeforeMawlid-Book` here. |
| `src/theme.ts` | Colour palette `C`, `W=1920`, `H=1080`, `FPS=60`. |
| `src/fonts.ts` | Local fonts via `@remotion/fonts`. Exports `AMIRI`, `QURAN`, `KUFI`, `NASKH`. |
| `src/timeline.ts` | Old 7-scene timing (`START`, `T(n,sec)`, `END`, `LEN`). The book version needs its **own** timeline file. |
| `src/Episode.tsx` | Old episode. Exports **`Sfx`**: an audio clip between two global frames with fades and loop. Reuse it. |
| `src/components/fx.tsx` | `clamp`, `EASE`, `EASE_IO`, `env(f,in,out,fadeIn,fadeOut)`, `prog(f,start,dur,ease)`, `Dust`, `Vignette`, `Grain`, `LightSweep`. |
| `src/components/ui.tsx` | `Draw` (stroke-drawn SVG path), `WordReveal`, `SourceBadge`, `ChapterTitle`, `MapLabel`, `Counter`. |
| `src/components/EraTimelineBar.tsx` | Bottom year bar (570 → 571). It is tied to the old timeline; adapt it or give it props. |
| `src/scenes/Scene2.tsx` | **`CONST_PATHS`**: Constantinople / Hagia Sophia line art as SVG path strings, viewBox 760×540, plus `Skyline`. |
| `src/scenes/Scene3.tsx` | **`TAQ`**: Taq Kasra (إيوان كسرى) line art, viewBox 760×540, and an animated SVG `Flame`. |
| `src/scenes/Scene4–7.tsx` | Kaaba drawing (Scene5), compass (Scene6), elephant silhouettes and logo «مسار السيرة» (Scene7). Reuse their SVG paths as pop-up artwork. |
| `src/three/World3D.tsx` | 3D terrain world plus **`Effects`** (exported): a manual `postprocessing` EffectComposer with Bloom, Tone mapping ACES, Chromatic aberration, Vignette and Noise. **Do NOT use `@react-three/postprocessing`'s `<EffectComposer>`**: it rendered blank frames in Remotion. Reuse this exported `Effects` pattern, which renders synchronously via `useFrame(() => composer.render(), 1)`. That `useFrame` is only a render hook; no time is read from it. |
| `src/three/camera3d.ts` | `makeCamera3`, `toCam3`, and `projector(cam)`, which projects 3D points to screen pixels for HTML labels. |
| `src/three/story3d.ts`, `WorldIn3D.tsx`, `terrainData.ts`, `shaders.ts` | The 3D terrain map storyline. Used for the map-dive on page 1 and the trade routes on page 5. |
| `public/terrain/*` | Baked terrain (`color.jpg`, `height.png`, `masks.png`, `meta.json`). |
| `public/sfx/*.wav` | wind, boom, dawn, ding, drone, fire, footsteps, page-turn, riser, shimmer, tension, tick, whoosh. |
| `scripts/make-sfx.py` | numpy SFX synthesizer. Add new paper sounds here (see §6). |
| `scripts/transcribe.py` | faster-whisper word timestamps → `src/transcript.json` (format `{key: {text, words:[{word,start,end}]}}`). |
| `script/book-script.md` | **The new narration script + storyboard** (also reproduced in §4 below). |

### Started for you (typechecks; extend it)

**`src/book/textures.ts`:**
- `rnd(i)`: seeded random.
- `canvasTex(key,w,h,draw)`: cached `CanvasTexture`.
- `fontsReady()`.
- `drawParchment`, `drawFrame` (gold manuscript border), `text()` (RTL canvas text), `scribble()` (illegible manuscript lines).
- `woodTex()`, `leatherTex(title)`.

**`src/book/engine.tsx`:**
- Book dimensions: `PW=1`, `PH=1.4`, `T=0.05`, `COVER`.
- Easing helpers `k()` and `pop()` (paper-snap overshoot).
- `useFontsReady()` (delayRender until the canvas fonts load).
- `bookCamera(keys)` + `CamRig`.
- **`Leaf`**: CPU-bent turning page. `turn` 0 = right, 1 = left; it has separate front and back textures.
- `Page` (static flat page L/R).
- **`Popup`**: a paper layer hinged on the page, rising 0→90° with `t`. It uses alpha-cutout canvas textures and casts alpha shadows via `customDepthMaterial`.
- **`Seal`**: a wax seal that drops and bounces.
- `Candle`: flickering point light and flame.
- `Table`, `BookBody`.

---

## 3. Visual identity

- **Set:**
  - A dark walnut table that fills the frame and fades to black at the edges.
  - The candle at the back-left is the main warm light.
  - A faint cool fill comes from the front-right.
  - A directional "window" light casts soft shadows from the pop-ups (enable `shadows` on `ThreeCanvas`, PCF soft shadows, a 2048 map).
  - The existing `Dust` motes float in the air.
- **Book:** a brown leather cover with gold tooling and «مسار السيرة» embossed on the front, cream parchment pages with burnt edges, and gold double frames.
- **Pop-ups:**
  - Layered cut paper: 2–4 layers per diorama at different depths for parallax.
  - Each layer is a cream or tinted paper fill with a **gold stroke edge**, which glows slightly with bloom.
  - Art comes from the existing SVG paths via `Path2D` on canvas (filled silhouettes plus gold strokes).
  - Layers snap upright with `pop()` overshoot, staggered 6–10 frames apart, and fold flat (reverse) before every page turn.
- **Colour code:**
  - Byzantium: gold `#E0A43A`.
  - Persia: crimson `#B3263A`.
  - Arabia: sand `#D9B47A`.
  - Mecca: warm white light `#FFE7B0`.
  - Darkness (page 6): ink black with copper.
- **Camera:** slow, cinematic dollies and orbits that always move a little; never static. It goes low and close into each diorama. Add depth of field (postprocessing `DepthOfFieldEffect`) focused on the active pop-up.
- **Transitions:**
  - A real 3D page turn with `Leaf`, a curl, a shadow sweep across the page, and a paper sound.
  - Pop-ups of the old spread fold down first, then the page turns, then the new pop-ups rise.
- **Post:** reuse `Effects` (bloom ~0.9, ACES), plus very light grain. Avoid crushed blacks; the candle-lit mood must still read clearly.
- **Typography:**
  - Chapter titles are inked onto the page texture (canvas) with Amiri.
  - Animated labels are HTML overlays positioned with `projector()` so they stick to 3D objects. Use `WordReveal` and `MapLabel` styles.
  - Keep the existing `ChapterTitle` (top-right) and `EraTimelineBar` (bottom) for series consistency.

---

## 4. Script + storyboard (8 pages)

The user will record **8 WAV files**, `public/audio/book/page0.wav` … `page7.wav`.

**Until they exist, build with placeholder durations:** `PDUR = [25, 45, 50, 50, 55, 55, 50, 40]` seconds.

**When the WAVs arrive:**
1. Run the transcription. Adapt `scripts/transcribe.py` to the new file names and output `src/book/transcript.json`.
2. Set each page's duration to `audio length + ~1.2 s` of breathing room.
3. Re-time every event to the **word timestamps** (the same approach as the old version: each visual beat lands on the word that names it).

Narration is Modern Standard Arabic.

### Page 0: Cover (~25 s)
- **Visual:**
  - Black frame, then the candle ignites (shimmer + boom).
  - Slow push-in on the closed book.
  - A gold glint sweeps across the embossed title «مسار السيرة» and the subtitle «العالم قبل المولد».
  - The cover opens (Leaf with the leather texture) onto a title spread: the right page has «العالم قبل المولد» in large gold ink and «النصف الثاني من القرن السادس الميلادي» below.
- **VO:**
  > في كل حكاية عظيمة، لحظةٌ تسبق البداية. لحظةٌ يكون فيها العالم على حافة التغيير، دون أن يدري.
  > قبل أن نفتح صفحة المولد الشريف، تعالوا نقلّب صفحات العالم كما كان: في النصف الثاني من القرن السادس الميلادي.

### Page 1: A world between two giants (~45 s)
- **Visual:**
  - Page turn. A pop-up **relief map** of the old world rises: a paper diorama from the terrain colour texture with layered mountain cut-outs.
  - The camera dives down into it and crossfades/zooms into the existing 3D terrain world (`World3D` with `env1`/`camera1` from `story3d.ts`, re-timed). The map page "becomes" the real world.
  - Byzantium glows gold from Constantinople and Persia crimson from Ctesiphon; the frontier burns between al-Sham and Iraq.
  - The camera ends on a tiny warm light in the desert: Mecca, with the label «مكة المكرمة» and the sub-label «بوادٍ غير ذي زرع».
  - The camera pulls back out of the page to the book.
- **VO:**
  > كان العالم يومئذٍ يغلي بصراعٍ لا يهدأ. إمبراطوريتان عظيمتان تتقاسمان الأرض: الروم البيزنطيون في الغرب، والفرس الساسانيون في الشرق.
  > تتنازعان النفوذ والثروة، وتتحكمان في مصائر الشعوب، وتُنهك كلٌّ منهما الأخرى في حروبٍ لا تنتهي.
  > وبينهما، في قلب صحراءٍ قاحلة، مدينةٌ صغيرة في وادٍ غير ذي زرع. مدينةٌ لم يحسب لها أحدٌ حسابًا.

### Page 2: Byzantium, the exhausted giant (~50 s), the first prototype to build
- **Visual:**
  - **Right page:** a gold pop-up of Constantinople in 4 layers:
    1. far skyline of domes and towers (darker paper);
    2. Hagia Sophia from `CONST_PATHS` (cream fill, gold strokes);
    3. the Theodosian sea walls with crenellated towers;
    4. a front strip of paper waves (muted blue).
  - The camera orbits low around it.
  - **Left page:** the heading «بيزنطة» with the sub-heading «العملاق المنهك», drawn into the texture.
  - Three **red wax seals** drop onto the left page with a thud, each with an embossed icon and an inked label (HTML, projected):
    - «ضرائب مرهقة» — cracked coin;
    - «صراعات مذهبية» — a split line that also visibly cracks across the page;
    - «حرب استنزاف» — a rusting sword.
  - Finally a **gold shield** pops up at the lower edge of the left page, labelled «الغساسنة — درع بيزنطة في الصحراء».
- **VO:**
  > في الشمال والغرب، تتربع بيزنطة على عرشها في القسطنطينية. قوةٌ عسكرية تمتد من الشام إلى مصر وسواحل المتوسط.
  > لكن خلف الأسوار الشاهقة، كان العملاق يتآكل من الداخل: ضرائب تُثقل كاهل الناس، وصراعاتٌ مذهبية عنيفة تمزّق الكنيسة، وحربٌ طويلة مع فارس تستنزف الخزائن.
  > ولكي تحمي حدودها الصحراوية، أقامت بيزنطة درعًا عربيًا في جنوب الشام: مملكة الغساسنة.

### Page 3: Persia, the throne and the fire (~50 s)
- **Visual:**
  - The page turns onto **Taq Kasra** (`TAQ` paths) as a crimson-and-gold pop-up with a huge arch, which the camera passes through.
  - A **3-tier class pyramid** rises in 3D (stacked boxes or paper tiers):
    - «الملوك والكهنة» on top, glowing gold;
    - «النبلاء والقادة» in the middle;
    - «عامة الناس» at the bottom: heavy, dark, slightly crushed.
  - A **Zoroastrian fire** burns in the centre: an animated flame (additive shader billboard or the SVG `Flame` as a texture) with a crackle SFX, captioned «الزرادشتية — دين الدولة».
  - A **crimson shield** pops up, labelled «المناذرة في الحيرة».
  - Ending: both pages lift and close inward like **pincers**, with the empty sand-coloured centre between them foreshadowing Arabia.
- **VO:**
  > وعلى الضفة الأخرى، في المدائن، يجلس كسرى على عرش فارس. دولةٌ غنية، لكنها أسيرة نظامٍ طبقيٍّ صارم: الملوك والكهنة في القمة، وعامة الناس تحت وطأة الضرائب.
  > وكانت النار المعبودة دين الدولة الرسمي.
  > وكما فعل الروم، صنع الفرس لأنفسهم درعًا عربيًا في العراق: المناذرة في الحيرة.
  > هكذا انقسم العالم المتحضر بين عملاقين، يضغطان من الشمال والشرق.

### Page 4: Arabia, sands without a banner (~55 s)
- **Visual:**
  - A sand-coloured spread with **dune pop-ups** in 3–4 wavy layers with parallax, and wind-blown sand particles.
  - A question inked large: «لماذا لم تبتلعها فارس أو الروم؟»
  - **Tribal banners** rise scattered across the page:
    - cloth flags on poles, made of a cloth-like subdivided plane waving with a deterministic sine;
    - each named in Amiri: قريش، ثقيف، هوازن، غطفان، كندة، بنو بكر، بنو تغلب;
    - they jitter and stay apart (no unity).
  - A fiery arc between «بنو بكر» and «بنو تغلب» labelled «حرب البسوس», with a `Counter` from 1 to 40 «عامًا» and the SourceBadge «الرحيق المختوم — المباركفوري».
  - Camel-caravan silhouettes cross the horizon.
  - The closing words «بلا مشروعٍ جامع… ولا رايةٍ واحدة» appear while the banners droop.
- **VO:**
  > وبين العملاقين، تمتد جزيرة العرب. لماذا لم تبتلعها فارس أو الروم؟
  > جزءٌ من الجواب في الجغرافيا: صحراءٌ شاسعة، ومناخٌ قاسٍ، وموارد لا تغري الجيوش.
  > وجزءٌ في أهلها: قبائل متفرقة، لكلٍّ منها رايتها وثأرها، لا تجمعها دولة. حتى إن حربًا كحرب البسوس امتدت، كما يروي التراث، أربعين عامًا.
  > كان في العرب شجاعةٌ وكرمٌ وإباء. لكن بلا مشروعٍ جامع، ولا رايةٍ واحدة.

### Page 5: Mecca, the House and the Ilaf (~55 s)
- **Visual:**
  - A valley spread with mountain pop-ups (the Hijaz ranges).
  - At the centre, the **Kaaba** is drawn in gold line by line (reuse the Scene5 drawing): a 3D box with a gold line-art texture and soft rays of light (god-ray sprites). **No people.**
  - A label «البيت الذي رفع قواعده إبراهيم وإسماعيل عليهما السلام».
  - The camera rises. Two **gold threads** extend from Mecca, south to Yemen («رحلة الشتاء — إلى اليمن») and north to al-Sham («رحلة الصيف — إلى الشام»), with distance `Counter`s (≈ 877 km and ≈ 1376 km; see `map.json` → `routeKm`).
  - Small camel silhouettes travel along the threads.
  - Last beat: a **parchment scroll unrolls** with the verse in Amiri Quran: «لِإِيلَافِ قُرَيْشٍ ۝ إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ», with the SourceBadge «سورة قريش» and a page-turn sound.
- **VO:**
  > وسط هذا الشتات، كانت لمكة مكانةٌ لا تشبهها مدينة. فيها البيت الذي رفع قواعده إبراهيم وإسماعيل عليهما السلام، قبلةُ العرب ومقصد حجّهم.
  > وبفضل هذا البيت، نالت قريش حرمةً وأمانًا، فعقد سادتها «الإيلاف»: عهود أمانٍ مع القبائل والممالك.
  > فسارت قوافلهم في رحلتين عظيمتين: رحلة الشتاء إلى اليمن، ورحلة الصيف إلى الشام. فصارت مكة قلب الجزيرة الديني والتجاري.

### Page 6: Darkness and the compass (~50 s)
- **Visual:**
  - The candle dims and gutters. **Black ink bleeds** across the page (an animated ink-spread mask shader on the page).
  - Four words rise from the ink as **black paper pop-ups with copper edges**: «عبادة الأوثان», «ظلم الضعفاء», «وأد البنات», «انحراف الرسالات».
  - A **3D copper compass** sits in the middle: a cylinder body, an engraved dial texture and a needle that spins and jitters without settling.
  - The wind ambience fades to **complete silence** before the hadith.
  - A dark card shows the hadith in Amiri with the SourceBadge «صحيح مسلم».
  - On «يعيد إليها البوصلة» the needle **locks north** with a soft ding. A thin **dawn line** of light crosses the page edge and the candle flame recovers.
- **VO:**
  > لكن خلف القوافل والأسواق، كان ظلامٌ روحيٌّ وأخلاقيٌّ يخيّم على العالم: أوثانٌ تُعبد، وضعفاءُ يُظلمون، وبناتٌ يُوأدن، ورسالاتُ السماء قد بُدّلت.
  > وقد وصف النبي ﷺ ذلك الزمان فقال، كما في صحيح مسلم:
  > «إن الله نظر إلى أهل الأرض، فمقتهم، عربهم وعجمهم، إلا بقايا من أهل الكتاب».
  > كانت البشرية كلها تنتظر نورًا، يعيد إليها البوصلة.

### Page 7: The threat from the south + outro (~40 s)
- **Visual:**
  - A violent page turn with a whoosh. `EraTimelineBar` flips **570 → 571** (tabular numerals).
  - A **red thread** crawls from «صنعاء» to «مكة» with ripple-warning rings at Mecca.
  - **Elephant silhouettes** pop up one after another on the page horizon as dark paper cut-outs with a red rim light. Each pop lands on a heavy footstep: the page shakes (camera shake plus a small book bounce).
  - Caption: «هدفٌ واحد: هدم الكعبة».
  - The book **closes**, the candle is **blown out** (smoke wisp), and in the dark the logo «مسار السيرة» (from Scene7) glows gold with «الحلقة القادمة: عام الفيل».
- **VO:**
  > وبينما ظنّت مكة أن جبالها وبُعدها عن الروم وفارس سيحميانها، كان خطرٌ حقيقيٌّ يزحف إليها من الجنوب.
  > جيشٌ عظيم يخرج من اليمن، تتقدمه فيلةٌ لم تعرفها العرب في حروبها، وهدفه واحد: هدم الكعبة.
  > تلك قصة عام الفيل. وموعدنا معها في الحلقة القادمة من «مسار السيرة».

---

## 5. Architecture to implement

```
video/src/book/
  textures.ts        (exists) canvas texture helpers
  engine.tsx         (exists) Leaf, Page, Popup, Seal, Candle, Table, BookBody, camera
  timeline.ts        PDUR, PSTART, PRE, TURN (≈ 1.6 s), BT(page, sec), BTOTAL
  art.ts             pop-up artwork → canvas textures (Path2D from the existing SVG paths:
                     CONST_PATHS, TAQ, Kaaba, elephants, compass dial, seals, shields, dunes, banners)
  spreads.ts         per page: left/right page textures + pop-up list {art, x, z, w, h, riseAt, foldAt}
  BookScene.tsx      <ThreeCanvas shadows> with Table, Candle(s), BookBody, static pages,
                     the turning Leaf, active pop-ups, extras (seals, compass, flags, flame, Kaaba, scroll)
  pages/Page0..7.tsx per-page 3D extras + HTML overlays (labels via projector, WordReveal, SourceBadge…)
  camera.ts          one continuous camera path (bookCamera keys) through the whole episode
  BookEpisode.tsx    composition: BookScene + overlays + VO + SFX (reuse Sfx) + ChapterTitle + EraTimelineBar
```

Register `WorldBeforeMawlid-Book` (1920×1080, 60 fps, `BTOTAL` frames) in `src/Root.tsx`.

### Page-turn state machine
Pages have global start frames `PSTART[n]`.

1. Pop-ups of page n−1 fold flat between `PSTART[n]−40` and `PSTART[n]`.
2. The `Leaf` turns from `PSTART[n]` to `PSTART[n]+TURN`:
   - front texture = old right page;
   - back texture = new left page;
   - the static right page swaps to the new right page when the turn starts;
   - the static left page swaps to the new left page when the turn lands.
3. New pop-ups rise after landing, staggered.

### Page 1 map-dive
Inside the same `ThreeCanvas`:
1. Dolly the camera down to the map pop-up.
2. Crossfade (a full-screen dissolve with a short white-gold bloom flash) into a second `ThreeCanvas` that renders `World3D` with a re-timed `camera1`/`env1`.
3. Use `<Sequence>` so only one canvas renders at a time; render cost matters.
4. Reverse the transition at the end of the page.

### Performance rules
- One `ThreeCanvas` at a time.
- Build geometries and textures once (`useMemo` + cache).
- Shadow map 2048, and only the key light casts shadows.
- Unmount pop-ups that are fully folded.
- Avoid huge canvas textures: 1024×1434 for pages, ≤1024 for pop-ups.

---

## 6. Sound design
Use `Sfx` from `src/Episode.tsx` (fades + loop).

- **Bed:**
  - A low `drone` throughout.
  - A soft candle crackle: add `candle.wav` to `scripts/make-sfx.py`, made of filtered noise with random pops from a seeded RNG.
- **Every page turn:** `page-turn` plus a soft `whoosh`.
- **Pop-ups rising:** add a short `paper-pop.wav` (a filtered noise burst plus a low thump). Use it on each layer at low volume, slightly varied.
- **Wax seals:** `boom` at low volume, plus `tick`.
- **Page 2:** a `shimmer` when the shield pops up.
- **Page 3:** `fire` under the flame; `tension` during the pincers.
- **Page 4:** the `wind` loop; `tension` on Basus.
- **Page 5:** `riser` → `shimmer` → `dawn` on the Kaaba; `page-turn` on the scroll.
- **Page 6:** the wind stops completely before the hadith; `ding` when the needle locks; `dawn` swell.
- **Page 7:** `whoosh` on the turn, `tension` loop, `footsteps` per elephant, `boom` on the last one, a candle-blow puff, `shimmer` on the logo.

Narration is always the loudest element; music/SFX sit ~−14 dB under the voice.

---

## 7. Workflow, in this order

1. Read the skills and the files listed in §2. Run `npx tsc -p .` to confirm a clean start.
2. Build `timeline.ts` (placeholder `PDUR`), `BookScene.tsx`, `camera.ts` and **page 0 + page 2** only.
3. **Show the user stills** of frames ~3 s, 10 s, the mid page-turn, and 3 frames from page 2. Wait for approval of the look.
4. Then build pages 1, 3, 4, 5, 6, 7 one at a time, showing 3–4 stills per page.
5. When the user provides `page0.wav … page7.wav`:
   - transcribe;
   - set `PDUR` from the audio lengths;
   - re-time all beats to word timestamps;
   - wire up the VO with `<Audio>` from `@remotion/media` inside `<Sequence layout="none">`.
6. Test render a 10-second slice:
   ```
   npx remotion render WorldBeforeMawlid-Book out/test.mp4 --gl=angle --concurrency=6 --frames=<a>-<b>
   ```
7. Full render:
   ```
   npx remotion render WorldBeforeMawlid-Book out/WorldBeforeMawlid_Book.mp4 --gl=angle --concurrency=6 --crf=17
   ```
8. Commit to the branch `ccr-5b512c08-k1sin9`, with clear messages, after each working milestone.

### Self-check before showing anything
- [ ] No humans anywhere.
- [ ] The Quran and hadith texts are exact, with sources visible.
- [ ] All Arabic text renders RTL and correctly shaped; no tofu boxes.
- [ ] No animation reads time from anything except `useCurrentFrame()`.
- [ ] Pop-ups never intersect the turning page (they fold before the turn).
- [ ] The camera is always gently moving, and labels don't overlap.
- [ ] `npx tsc -p .` is clean.
