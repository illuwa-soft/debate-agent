"""Unicode 17.0.0 Unihan.zip에서 폰트 분할용 상용 등급만 추출합니다."""

import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

archive = Path(sys.argv[1])
assert hashlib.sha256(archive.read_bytes()).hexdigest() == (
    "f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e"
), "Unicode 17.0.0 Unihan.zip 원본이 필요합니다"

tiers = {"SC": [set(), set(), set()], "TC": [set(), set()]}
with ZipFile(archive) as source:
    for name in source.namelist():
        for line in source.read(name).decode().splitlines():
            if not line or line.startswith("#"):
                continue
            point, property_name, value = line.split("\t")
            char = chr(int(point[2:], 16))
            if property_name == "kTGH":
                year, index = map(int, value.split(":"))
                assert year == 2013 and 1 <= index <= 8105
                tier = 0 if index <= 3500 else 1 if index <= 6500 else 2
                tiers["SC"][tier].add(char)
            elif property_name == "kBigFive":
                # apostrophe는 CNS와 다른 Big5 매핑의 대체 코드 포인트입니다.
                code = int(value.rstrip("'"), 16)
                if 0xA440 <= code <= 0xC67E:
                    tiers["TC"][0].add(char)
                elif 0xC940 <= code <= 0xF9D5:
                    tiers["TC"][1].add(char)

assert [len(tier) for tier in tiers["SC"]] == [3500, 3000, 1605]
assert [len(tier) for tier in tiers["TC"]] == [5402, 7653]
output = {
    region: ["".join(sorted(tier)) for tier in groups]
    for region, groups in tiers.items()
}
(Path(__file__).parent / "font-data/chinese-tiers.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2) + "\n"
)
