# 실행: uv run --with 'fonttools[woff]==4.61.1' scripts/subset-chinese-fonts.py
"""SC/TC 자형과 가변 축을 보존하는 자체 호스팅 dynamic subset 생성기."""

import json
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/fonts/source-han"
OUTPUT.mkdir(parents=True, exist_ok=True)
TIERS = json.loads((ROOT / "scripts/font-data/chinese-tiers.json").read_text())
# 등급 목록은 한자만 담으므로 본문에 흔한 문장부호·전각 문자는 첫 상용 등급에 함께 둡니다.
PUNCTUATION = (
    set(range(0x2000, 0x2070)) | set(range(0x3000, 0x3040)) | set(range(0xFF00, 0xFFF0))
)


def unicode_range(points):
    return ",".join(f"U+{point:X}" for point in sorted(points))


rules = []
for locale, region in [("zh-Hans", "SC"), ("zh-Hant", "TC")]:
    source = (
        ROOT
        / f"node_modules/@fontpkg/source-han-sans-{region.lower()}-vf"
        / f"SourceHanSans{region}-VF.ttf.woff2"
    )
    with TTFont(source) as font:
        supported = set(font.getBestCmap())

    # 번역 파일과 ASCII를 묶어 첫 화면 및 고정 UI에서 수십 개 청크를 받지 않게 합니다.
    text = (ROOT / f"app/i18n/messages/{locale}.ts").read_text()
    ui = ({ord(char) for char in text} | set(range(0x20, 0x7F))) & supported
    remaining = supported - ui
    groups = [("ui", ui)]
    # 상용 등급을 섞지 않습니다. 같은 등급 안에서만 코드 포인트로 정렬합니다.
    for tier, chars in enumerate(TIERS[region], start=1):
        members = {ord(char) for char in chars} | (PUNCTUATION if tier == 1 else set())
        points = sorted(remaining & members)
        # TC 첫 상용 등급과 문장부호는 한 청크로 압축해 중복 전송을 줄입니다.
        chunk_size = 8192 if region == "TC" and tier == 1 else 4096
        groups.extend(
            (
                f"common-{tier}-{index // chunk_size}",
                set(points[index : index + chunk_size]),
            )
            for index in range(0, len(points), chunk_size)
        )
        remaining -= set(points)
    rare = sorted(remaining)
    groups.extend(
        (f"rare-{index // 4096}", set(rare[index : index + 4096]))
        for index in range(0, len(rare), 4096)
    )
    # 이전 분할에서 남은 파일은 배포하지 않습니다.
    for path in OUTPUT.glob(f"DebateHan{region}-*.woff2"):
        path.unlink()
    covered = set()
    for name, points in groups:
        assert not covered & points
        covered |= points
        filename = f"DebateHan{region}-{name}.woff2"
        options = subset.Options()
        options.flavor = "woff2"
        options.recalc_timestamp = False
        with TTFont(source) as font:
            subsetter = subset.Subsetter(options=options)
            subsetter.populate(unicodes=points)
            subsetter.subset(font)
            # OFL의 Reserved Font Name을 파생 폰트 이름에 사용하지 않습니다.
            for record in font["name"].names:
                if record.nameID in (1, 3, 4, 6, 16, 21, 25):
                    value = (
                        f"DebateHan{region}"
                        if record.nameID in (3, 6, 25)
                        else f"Debate Han {region}"
                    )
                    record.string = value.encode(record.getEncoding())
            font.save(OUTPUT / filename)
        rules.append(
            "@font-face {\n"
            f"  font-family: 'Debate Han {region}';\n"
            "  font-style: normal;\n"
            "  font-weight: 100 900;\n"
            "  font-display: swap;\n"
            f"  src: url('/fonts/source-han/{filename}') format('woff2');\n"
            f"  unicode-range: {unicode_range(points)};\n"
            "}\n"
        )
        print(json.dumps({"file": filename, "bytes": (OUTPUT / filename).stat().st_size}))
    assert covered == supported

(ROOT / "app/source-han-subsets.css").write_text(
    "/* scripts/subset-chinese-fonts.py 생성 — 직접 수정하지 마세요. */\n"
    + "\n".join(rules)
)
