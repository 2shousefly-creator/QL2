# Hướng dẫn mỹ thuật cho tám nhóm

Dùng ImageGen tích hợp của OpenAI, bật nền trong suốt. Các đoạn dưới lưu nội dung chỉ đạo theo thứ tự tấm. Đã lược tiền tố kỹ thuật ở nhóm 1–7. Hướng dẫn chung cho lần vẽ tiếp theo nằm dưới đây. Vị trí từng ô theo [subjects.mjs](subjects.mjs). Một số ô dư trong bản phác đã bỏ. Bộ nguồn đóng gói là [các ảnh đã tách nền](masters), nên không cần sinh lại ảnh bằng mô hình khi chỉnh khớp hoặc xuất atlas.

## Phong cách

Original production game sprite sheet, transparent alpha background. Completely separate evenly spaced individual sprites aligned in a strict rectangular grid with clear empty alpha gutters. Perfect ORTHOGRAPHIC OVERHEAD VIEW. Crisp premium painted 2.5D sci-fi arcade art, symmetrical bold graphic silhouettes, dark ink shadow bevels below panels, tiny light-catching silver chamfers, rich glossy enamel and dimensional faceted metal, focused upper-left highlights, deep occlusion, saturated luminous colored inlays WITHIN the shapes only. Readable large areas of solid color. NO cast shadows outside, exhaust flames, trails, bloom outside, dust, bases, lettering, border, text, headings, grid lines, logos or backdrop. All isolated whole shapes centered in their own cells. Preserve clear transparent margin on every side.

## 0 · Chiến cơ

```text
Original production game sprite sheet, transparent alpha background. Completely separate evenly spaced individual sprites aligned in a strict rectangular grid with clear empty alpha gutters. Perfect ORTHOGRAPHIC OVERHEAD VIEW. Crisp premium painted 2.5D sci-fi arcade art, symmetrical bold graphic silhouettes, dark ink shadow bevels below panels, tiny light-catching silver chamfers, rich glossy enamel and dimensional faceted metal, focused upper-left highlights, deep occlusion, saturated luminous colored inlays WITHIN the shapes only. Readable large areas of solid color. NO cast shadows outside, exhaust flames, trails, bloom outside, dust, bases, lettering, border, text, headings, grid lines, logos or backdrop. All isolated whole shapes centered in their own cells. Preserve clear transparent margin on every side. Square canvas, EXACTLY 9 different hero spaceships, THREE COLUMNS and THREE ROWS. Every ship points straight UP towards top edge, engines near bottom center. Give each distinct silhouette. Each in its own equal square cell. Row 1 left to right: (1) narrow silver and blue arrowhead interceptor, swept-back V notched wings, one central rear nozzle, ice blue light stripe down spine, dark cyan canopy; (2) wide chunky dark titanium bulldog shuttle with stepped AMBER armored box shoulders, recessed orange core in center, 2 square engines, squared tail; (3) sleek obsidian black and royal PURPLE integrated batwing stealth craft with angular violet trims, negative scalloped tail gaps. Row 2: (4) long four-pointed starship, two open orbital loops on shoulders, radiant ORANGE crystal cockpit and pearl hull with copper accents; (5) black ceramic ship with curving bright flame-shaped scimitar wings and red-orange heat vent slits; (6) metallic TEAL manta ray with two curling wave wings cupping the body, jade aqua. Row 3: (7) bright SILVER metallic angel feather segmented wings, gold trim narrow spine fighter; (8) dark emerald green biomechanical seed bud vessel with split lobed leaf wings, lime bioluminescent veins; (9) bulky hexagon turtle shell ship with layered brown basalt stone armor, glowing yellow gold geothermal fissures and honey core. Keep all 9 visually distinct, independent and separated, the same style and strict arrangement.
```

## 1 · Leviathan

```text
Every spacecraft points straight UP towards TOP edge. Landscape canvas 4:3, EXACTLY TWELVE sprites in FOUR columns and THREE rows. Industrial space fleet of worn silver and deep blue-grey armor, bright CORAL RED accents and tiny hot orange lights. Unique unusual spacecraft. Row 1: tiny narrow swept scout, delta fighter with red fins, broad double-pontoon attacker, tapered red dart kamikaze. Row 2: bomber with twin bulbous nacelles, heavily plated elite with curved tusks, long spine sniper, jammer with giant circular radar dish. Row 3: squat flying box fortress with slab shoulders, acid bomber with two round glowing lime chemical tanks, radar hunter with antenna dishes and forward claws, little floating hologram decoy emitter drone.
```

## 2 · Bão Từ

```text
Square image EXACTLY FOUR COLUMNS by FOUR ROWS in strict equal cells. Every spacecraft points straight UP towards TOP edge. Exactly 16 different magnetic spacecraft. Midnight cobalt anodized metal with opposing bright pink and cyan magnetic poles, ceramic white bevels, floating joints, prismatic shards. Row 1: orbital wasp drone with arc wings, crescent hook reaver, mine pod seeder with side balls, clawed horseshoe magnetic leech. Row 2: prism manta, broad segmented swarm carrier, tiny three prong micro drone, cyclone four blade propeller ace. Row 3: lattice architect drone, satellite with two rectangular panels, elaborate elite prism sovereign with angular crystal fan, elite mine warden with circle of armored pods. Row 4: massive polarity warden with U-shaped prongs, ornate swarm overlord with multiple side hangars, elite arc reaver prime with twin scythes, small spherical magnetic mine with tri-fins.
```

## 3 · Tâm Bão Lôi Điện

```text
Square image EXACTLY FOUR COLUMNS by FOUR ROWS in strict equal cells. Every spacecraft points straight UP towards TOP edge. Exactly 16 different high voltage spacecraft, navy metal with vivid ELECTRIC BLUE cores, serrated lemon yellow lightning shaped fins, white segmented porcelain insulators. Row 1: spark wasp, long narrow volt lancer, oval storm capacitor, storm weaver with curved coils. Row 2: three-bladed ion hunter, thick armored thunderhead, long-tailed storm herald with antennae, large volt executioner with two large axe-like wings. Row 3: elite capacitor prime with two cylinders, ion arbiter with hanging vanes, boxy thunder bastion, six winged arc seraph. Row 4: huge elaborate storm weaver prime with four spider arms, small round three-pin electrical node, large HEXAGONAL omega node with six radial spikes, tall storm conductor with copper coils.
```

## 4 · Ảo Cảnh Phân Mảnh

```text
Square image EXACTLY FOUR COLUMNS by FOUR ROWS in strict equal cells. Every spacecraft points straight UP towards TOP edge. Exactly 16 different mirage spacecraft made of mirror facets, blackened silver, luminous ultraviolet and cool magenta glass with icy blue bevel highlights, floating shards. Row 1: narrow mirage wisp, long parallax lancer, broad holo bastion, triangular veil weaver. Row 2: clawed echo hunter, thick dual hangar phantom carrier, mirror arbiter with ring, spiky null jailer. Row 3: sharp refraction ace, huge glass monarch with ornate fan crown, phantom executioner with giant blade wings, veil architect with four geometric square panels. Row 4: elite echo bastion prime with three tiers of armor, six-winged parallax seraph, elaborate fracture sovereign with broken halo, tiny mirrored helper drone with four floating shards.
```

## 5 · Công Phá Tổ Máy

```text
Square image EXACTLY FOUR COLUMNS by FOUR ROWS in strict equal cells. All creatures with heads towards BOTTOM of image. Exactly 16 different MECHANICAL BEETLE aircraft. Insect robots with polished obsidian and burnt bronze interlocking industrial shells, vivid hot amber hexagonal blast furnaces, glowing clusters of eyes, orange steel blade wings. Row 1: pointy swarm needler, wide flying razor glider, round shield beetle, siege spitter with huge mandibles. Row 2: signal weaver with antennae, repair wasp with mint energy, razor marshal elite with four blades, enormous aegis regent with scalloped shield armor. Row 3: bombard prelate with side tanks, disruptor monarch with gold antenna crown, forge matron with fiery hive belly, broad brood ark mothership with twin honeycomb side hangars. Row 4: towering crucible ark mothership with orange hollow blast furnace between two armored mandibles, small exposed honeycomb reactor, compact mechanical repair pod, a tiny hive worker.
```

## 6 · Cánh Rừng Bí Ẩn

```text
Square image EXACTLY FOUR COLUMNS by FOUR ROWS in strict equal cells. All creatures with heads towards BOTTOM of image. Exactly 16 strictly organic alien fantasy forest monsters, top-down view, detailed luminous colorful chitin, fine translucent veined wings, bioluminescent eyes, saturated deep colors. NO spaceships. Row 1: bright green praying mantis folded forelimbs, striped yellow hornet, lilac blue luna moth with scalloped wings and tails, purple bat with toxic lime green fangs. Row 2: crimson black web spider with eight legs, blue spirit firefly glowing gold abdomen, huge emerald mantis lord with giant horns and scythe arms, regal pink moth queen with colorful eyespots. Row 3: giant purple bat lord with red horns, large ornate ivory spider matriarch, ancient turquoise firefly with antlers, evil red brood queen with spined abdomen. Row 4: silk wrapped ancient egg cocoon, circular white spider web node with purple pearl in center, tiny woodland beetle, folded chrysalis.
```

## 7 · Sáu Boss

```text
All six seen directly from above with front facing BOTTOM edge. Landscape 3:2. EXACTLY SIX huge spectacular capital ship bosses, 3 columns and 2 rows. Each in its own square tile with margin, same visual size, intricate but very distinct readable silhouettes. Row 1 left: massive flying industrial LEVIATHAN battleship fortress, two big silver box shoulders with coral red enamel and a long raised layered central armored spine and hot red center; middle: magnetic crown flying fortress with satellite-like segmented metallic crescent arcs in a circular shape flanking a dark royal blue spired crown, cyan and pink light streaks; right: STORM flying fortress with two wide jagged folded lightning bolt wings, dark electric blue armor, bright cyan central reactor, yellow ceramic conductors. Row 2 left: PARALLAX massive angular violet mirrored crystal mask ship with layered fragmented glass wings and black empty diamond hole in the center; middle: HIVE huge mechanical insect queen, interlocking dark plated segments, two enormous copper steel mechanical wings, amber honeycomb furnace pods; right: FOREST QUEEN a truly organic fantastical bioluminescent moth spider queen beast with great branching antler crown, radiant pink and turquoise abdomen, many limbs and fine silver silk, immense violet moth wings. No humanoids.
```
