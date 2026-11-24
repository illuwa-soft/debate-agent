# 실행: uv run --with 'fonttools[woff]==4.61.1' scripts/check-chinese-font-assets.py
"""배포 파일의 범위·가변 축·지역 자형을 원본과 대조합니다."""

import re
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
CSS = (ROOT / "app/source-han-subsets.css").read_text()


def axes(font):
    return [
        (axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue)
        for axis in font["fvar"].axes
    ]


def outline(font, point):
    glyphs = font.getGlyphSet()
    pen = DecomposingRecordingPen(glyphs)
    glyph = glyphs[font.getBestCmap()[point]]
    glyph.draw(pen)
    return glyph.width, pen.value


for region in ("SC", "TC"):
    source = TTFont(
        ROOT
        / f"node_modules/@fontpkg/source-han-sans-{region.lower()}-vf"
        / f"SourceHanSans{region}-VF.ttf.woff2"
    )
    covered = set()
    checked = set()
    # UI 여부와 무관하게 상용자와 희귀자의 다운로드 경계를 검사합니다.
    # 본문에 흔한 문장부호도 rare 청크로 떨어지지 않아야 합니다.
    common_examples = set(map(ord, "雨鸟鱼" if region == "SC" else "雨鳥魚"))
    common_examples |= set(map(ord, "！；（）、《》…—“”‘’「」"))
    common_checked = set()
    count = 0
    for block in CSS.split("@font-face")[1:]:
        if f"'Debate Han {region}'" not in block:
            continue
        path = re.search(r"url\('(/fonts/[^']+)'\)", block)[1]
        declared = {int(value, 16) for value in re.findall(r"U\+([0-9A-F]+)", block)}
        with TTFont(ROOT / "public" / path.lstrip("/")) as font:
            points = set(font.getBestCmap())
            assert points == declared, path
            assert not covered & points, path
            assert axes(font) == axes(source), path
            assert font["name"].getDebugName(1) == f"Debate Han {region}", path
            covered |= points
            for point in common_examples & points:
                assert "-ui." in path or "-common-1-" in path, (path, point)
                common_checked.add(point)
            if ord("龘") in points:
                # 龘는 TGH 밖이지만 Big5 차상용 영역(F9D5)에는 있습니다.
                expected = "-rare-" if region == "SC" else "-common-2-"
                assert expected in path, path
            for point in map(ord, "骨直令龘"):
                if point in points:
                    assert outline(font, point) == outline(source, point), (path, point)
                    checked.add(point)
        count += 1
    assert covered == set(source.getBestCmap()), region
    assert checked == set(map(ord, "骨直令龘")), region
    assert common_checked == common_examples, region
    print(f"{region}: {count}개 파일, {len(covered)}개 코드 포인트, 가변 축·지역 자형 통과")
    source.close()
