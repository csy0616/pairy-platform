# 페어리 키링 6종

앱의 `public/keyring` 그림을 만드는 원본. Blender 파이썬(`pip install bpy`)으로 돌아요.

1. `python3 spin.py orb 800 30 " -28,-24,-20,-16,-12,-8,-4,0,4,8,12,16,20,24,28"` 처럼 `heartc` `orb` `compact` `jelly` `chrome` `perfume` 을 하나씩 뽑아요. 결과는 `fr2` 폴더에 쌓이고, 모양 하나에 15분쯤 걸려요
2. `python3 pack.py` 는 사이 각도를 채워 시트로 묶고 `src/lib/keyring-frames.json` 을 새로 써요. 맨 위 `OUT` 과 맨 아래 경로를 내 폴더에 맞게 바꿔요

- 모양은 `y2k.py` 의 같은 이름 함수, 도트 요정은 `fairy2()`, 요정 색은 `pack.py` 의 `PALS`
- 숫자 글씨는 갈무리11(`galmuri11.ttf`, OFL)을 같은 폴더에 두고 써요
- 움직임은 앱의 `src/lib/keyring-motion.ts`, 그리는 곳은 `src/components/Keyring.tsx`
