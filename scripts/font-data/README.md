# 중국어 폰트의 상용 등급

`chinese-tiers.json`은 Unicode 17.0.0 Unihan의 두 속성을 추출한 파일입니다.
앱 빌드와 폰트 재생성에서는 네트워크 없이 이 고정 목록을 읽습니다.
데이터 이용 조건은 [UNICODE-LICENSE.txt](UNICODE-LICENSE.txt)에 있습니다.

- SC: [`kTGH`](https://www.unicode.org/reports/tr38/#kTGH)의 通用规范汉字表
  (2013) 1급 3,500자, 2급 3,000자, 3급 1,605자를 각각 한 등급으로 둡니다.
  1급이 더 자주 쓰이며, 3급에는 인명·지명·과학기술용 글자가 포함됩니다.
- TC: [`kBigFive`](https://www.unicode.org/reports/tr38/#kBigFive)의
  [Big5](https://en.wikipedia.org/wiki/Big5) 상용 영역 `A440–C67E`,
  차상용 영역 `C940–F9D5`를 각각 한 등급으로 둡니다.
  Unihan의 대체 코드 포인트도 포함하므로 각각 5,402자·7,653자입니다.
  이는 常用國字標準字體表 4,808자 자체가 아니라 Big5의 상용 구분입니다.

이것은 **빈도 등급**이지 개별 글자의 정확한 빈도 순위는 아닙니다.
등급 안에서는 결정적인 결과를 위해 코드 포인트로 정렬합니다.
목록 밖 문자도 원본 폰트가 지원하면 희귀 청크에 남기며, 글자 변환은 하지 않습니다.
벤치마크 문장이나 UI 번역을 이 목록에 추가하지 않습니다.

## 원본에서 다시 추출

```sh
curl -fL https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip -o /path/to/Unihan.zip
python3 scripts/extract-chinese-font-tiers.py /path/to/Unihan.zip
```

추출기는 원본 ZIP의 SHA-256
`f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e`와
등급별 문자 수를 검사합니다. Unicode 데이터를 갱신하려면 출처·해시·등급 수를
함께 검토하고 폰트와 브라우저 측정도 다시 생성해야 합니다.
