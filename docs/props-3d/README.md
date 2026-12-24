# 3D 소품 만드는 법

로제트, 키캡, 계산기, MP3, 스위치, 바구니, 큐빅과 새 스티커 12개는 이 폴더의 파이썬 코드로 만든 3D 그림이에요.
남의 사진이나 모델은 쓰지 않았어요. 앱은 이 폴더를 읽지 않으니, 모양을 바꿀 때만 필요해요.

```bash
pip install bpy pycairo opencv-python-headless numpy pillow   # 파이썬 3.13
cd docs/props-3d
python tex.py                              # 천 무늬와 레이스
python ros.py bowbadge,cockade 640 96      # 이름, 가로 픽셀, 샘플 수 (24 면 빠른 미리보기)
python obj.py key,calc,velvetbow 500 96
python bake.py                             # public 폴더에 webp 로 (그림을 모두 만든 뒤에)
```

- `lib.py`: 조명, 새틴·레이스 재질, 리본 고리·주름·매듭·큐빅 모양
- `ros.py`: 로제트 5종 · `obj.py`: 물건 · `sti.py`: 스티커
- 색이 바뀌는 부분은 재질의 `tint` 값으로 정해요. `{이름}-t.webp` 로 따로 나와요.
- `ui.py` → `bakeui.py`: 키캡, 만보기, 리본, 토글 (`public/ui`)
- `fr.py` → `bakefr.py`: 사진 프레임 조각. 큐빅, 구슬, 크롬 덩굴, 꽃 (`public/parts`)
- `fr2.py` → `bake2.py`: 생크림, 딸기, 네잎클로버, 풍선 별 (`public/parts`), 하트 셔터(`public/ui`), 촬영 화면 벽지(`public/textures/wall.webp`)
- `seal.py` → `sealc.py`: 날개 하트 실링과 세 가지 색 · `env.py <테마>`: 봉투 다섯 조각 (`public/letter`). 봉투는 3D 없이 그림
- `phone.py` → `bakephone.py`: 디카, 하트 폰, 큐빅 폰 프레임과 큐빅 테, 별 (`public/devices`). `python phone.py dica_t 900 56`
- `cam3.py` (`cam2.py`, `phone_lib.py` 를 불러 씀) → `bakecam.py`: 촬영 화면의 몸체, 단추, 셔터, 보석. `python cam3.py body-silver 780 44`
- `st2.py`: 클립, 집게, 단추, 압정, 카세트 · `desk.py` (`paperkit.py`): 책상, 표지, 찢은 종이, 테이프 (`python desk.py desk cover scrap tape`)
- `bg.py`: 레오파드, 누빔, 크롬, 글리터 무늬 (`public/backgrounds`). 3D 없이 numpy 로만
- 스크립트 안의 폴더 주소는 만든 컴퓨터 기준이라, 다시 돌릴 때는 맨 위의 주소를 바꿔 주세요.
