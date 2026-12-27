"""Render the study's camera sequence to a silent MP4. Run from project root."""
import argparse, base64, math, os, subprocess
from pathlib import Path
from shot import open_, sync_playwright

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--width',default=1280,type=int)
    parser.add_argument('--fps',default=24,type=int)
    parser.add_argument('--light',choices=['day','low','night'],default='day')
    parser.add_argument('--start',type=float,default=0)
    parser.add_argument('--seconds',type=float,default=17)
    parser.add_argument('--port',type=int,default=8253)
    a=parser.parse_args()
    if a.output.suffix.lower()!='.mp4' or a.output.exists():
        parser.error('Choose a new .mp4 path')
    if a.width<480 or a.width%2 or a.fps<1 or a.start<0 or a.seconds<=0:
        parser.error('Use even width >=480, positive fps and duration, and start >=0')
    with sync_playwright() as p:
        b,g=open_(p,a.width,2*round(a.width*9/32),port=a.port)
        try:
            duration=g.evaluate('study.story.length')
            if a.start>=duration:parser.error('Start time exceeds story length')
            n=math.ceil(min(duration-a.start,a.seconds)*a.fps)
            g.evaluate("v=>document.querySelector('[name=light][value='+v+']').click()",a.light)
            cmd=['ffmpeg','-nostdin','-n','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',str(a.fps),'-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',str(a.output)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
                for i in range(n):
                    data=g.evaluate("""t=>{study.story.seek(t);study.draw();return document.getElementById('c').toDataURL('image/jpeg',.98).split(',')[1]}""",a.start+i/a.fps)
                    encoder.stdin.write(base64.b64decode(data))
                    if i%a.fps==0:print(f'Frame {i+1} of {n}',flush=True)
                encoder.stdin.close()
                if encoder.wait():raise RuntimeError('FFmpeg failed')
        finally:
            b.close()
    print(a.output)
if __name__=='__main__':main()
