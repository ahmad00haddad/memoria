# Assemble the PDF guide, favicon.ico and print PDFs, then drop the intermediate pages
import pathlib,io
from PIL import Image
O=pathlib.Path(__file__).resolve().parents[1]
pg=[Image.open(f).convert('RGB') for f in sorted((O/'guide').glob('*.png'))]
pg[0].save(O/'halesse-brand-guide.pdf',save_all=True,append_images=pg[1:],resolution=144,quality=95)
Image.open(O/'icon/favicon-48.png').save(O/'icon/favicon.ico',sizes=[(16,16),(32,32),(48,48)],append_images=[Image.open(O/f'icon/favicon-{s}.png') for s in (16,32)])
import fitz
d=fitz.open()
for n in ('front','back'):
    s=fitz.open(O/f'print/card-{n}.svg'); p=fitz.open('pdf',s.convert_to_pdf()); mm=72/25.4
    q=d.new_page(width=91*mm,height=61*mm); q.show_pdf_page(q.rect,p,0); q.set_trimbox(fitz.Rect(3*mm,3*mm,88*mm,58*mm))
d.save(O/'print/business-card.pdf'); print(len(pg),'pages')
import shutil; shutil.rmtree(O/'guide')
