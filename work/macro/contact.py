from PIL import Image
import sys
a=Image.new('RGB',(1200,1110))
for i,n in enumerate('entry master hands glow form archive lit detail'.split()):
 b=Image.open(sys.argv[1]+'/'+n+'.png')
 b.thumbnail((600,277))
 a.paste(b,(600*(i%2),277*(i//2)))
a.save('work/macro/clean.jpg',quality=92)

