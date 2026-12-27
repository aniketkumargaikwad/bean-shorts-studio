"""Cuts the two renders into the files YouTube, Instagram and Facebook want and adds the Hindi line. python pack.py <avatar.jpg> <banner.jpg> <font.ttf> <outdir>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, features
assert features.check('raqm'), 'Hindi letters need raqm'
a, b, font, out = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'), sys.argv[3], Path(sys.argv[4]); out.mkdir(parents=True, exist_ok=True)
a.resize((800, 800), Image.LANCZOS).save(out / 'avatar.png')
m = Image.new('L', (600, 600), 0); ImageDraw.Draw(m).ellipse((6, 6, 594, 594), fill=255); w = a.resize((600, 600), Image.LANCZOS).convert('RGBA'); w.putalpha(m); w.resize((150, 150), Image.LANCZOS).save(out / 'watermark.png')
assert b.size == (2560, 1440), b.size
def line(im, xy, words, size, fill):
    f = ImageFont.truetype(font, size, layout_engine=ImageFont.Layout.RAQM); sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0] + 4, xy[1] + 6), words, font=f, fill=(0, 0, 0, 170), language='hi'); sh = sh.filter(ImageFilter.GaussianBlur(5))
    im = Image.alpha_composite(im.convert('RGBA'), sh); d = ImageDraw.Draw(im); d.text(xy, words, font=f, fill=fill, language='hi'); print(words, 'from', xy, 'to', d.textbbox(xy, words, font=f, language='hi')[2:]); return im.convert('RGB')
b = line(b, (1275, 742), 'हर चीज़ के पीछे की असली कहानी', 50, '#ffffff'); b = line(b, (1275, 822), 'रोज़ दोपहर 2 बजे · hero आप', 50, '#d2f53c')
b.save(out / 'banner.jpg', quality=93, subsampling=0); assert (out / 'banner.jpg').stat().st_size < 6e6
b.crop((507, 508, 2053, 931)).save(out / 'phone_view.jpg', quality=92)                 # what a phone shows of the banner
c = b.crop((330, 300, 2230, 1023)).resize((1640, 624), Image.LANCZOS); c.save(out / 'facebook_cover.png')
s = Image.new('RGB', (420, 120), '#0f0f0f'); x = 12
for n in (96, 64, 48, 32): t = a.resize((n, n), Image.LANCZOS); k = m.resize((n, n), Image.LANCZOS); s.paste(t, (x, 60 - n // 2), k); x += n + 24
s.save(out / 'small_sizes.png')
