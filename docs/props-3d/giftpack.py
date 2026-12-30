from PIL import Image
O='/home/claude/csy0616/pairy-platform/apps/web/public/gift/'
import os; os.makedirs(O,exist_ok=True)
for n in('xmas','love','white','party','moon'):
    for p in('box','lid'): Image.open(f'gift/{n}-{p}.png').crop((95,140,715,740)).resize((496,480),Image.LANCZOS).save(f'{O}{n}-{p}.webp',quality=88,method=6)
