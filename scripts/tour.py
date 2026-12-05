"""Build a GIF from real UI screenshots. Requires Pillow; run after npm run screenshots."""
from pathlib import Path
from PIL import Image, ImageOps
media = Path(__file__).resolve().parents[1] / 'docs' / 'media'
frames = []
for name in ['overview', 'all-black', 'appearance', 'custom-colors', 'ara-agents', 'studio', 'conversation']:
    source = Image.open(media / f'{name}.png').convert('RGB')
    frame = Image.new('RGB', (1008, 784), '#101014')
    fitted = ImageOps.contain(source, frame.size, Image.Resampling.LANCZOS)
    frame.paste(fitted, ((frame.width-fitted.width)//2, (frame.height-fitted.height)//2))
    frames.append(frame.quantize(colors=192))
frames[0].save(media / 'ultra-tour.gif', save_all=True, append_images=frames[1:], duration=2400, loop=0, optimize=True, disposal=2)
print('Created ultra-tour.gif from 7 real UI captures.')
