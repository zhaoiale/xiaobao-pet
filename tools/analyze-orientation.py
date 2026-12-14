"""临时工具：定量检测 sleep/walk 帧的朝向一致性（水平翻转检测）。
规则：对每帧主体做水平镜像，若镜像与参考帧更相似则说明该帧朝向相反。
"""
import os, sys
from PIL import Image

PET = r"C:\Users\zjl\Doubao\chats\2026-10-15\new-chat\xiaobao-pet-v2\src\assets\pet"

def load(name):
    img = Image.open(os.path.join(PET, name)).convert("RGBA")
    return img

def subject_mask(img):
    a = img.split()[3]
    return a.point(lambda v: 1 if v > 40 else 0)

def similarity(img1, img2):
    """在主体交集区域上的 RGB 平均绝对差（越小越相似）。"""
    m1 = subject_mask(img1); m2 = subject_mask(img2)
    both = Image.eval(m1, lambda v: 1 if v else 0)
    # 交集
    inter = ImageChopsMultiply(m1, m2) if 'ImageChopsMultiply' in dir() else None
    from PIL import ImageChops
    inter = ImageChops.multiply(m1, m2)
    bbox = inter.getbbox()
    if not bbox:
        return 999
    r1, g1, b1 = img1.convert("RGB").split()
    r2, g2, b2 = img2.convert("RGB").split()
    pix1 = img1.convert("RGB")
    pix2 = img2.convert("RGB")
    px1 = pix1.load(); px2 = pix2.load()
    total = 0.0; cnt = 0
    for y in range(bbox[1], bbox[3], 2):
        for x in range(bbox[0], bbox[2], 2):
            if inter.getpixel((x, y)):
                p1 = px1[x, y]; p2 = px2[x, y]
                total += abs(p1[0]-p2[0]) + abs(p1[1]-p2[1]) + abs(p1[2]-p2[2])
                cnt += 1
    return total / max(cnt, 1)

def analyze(prefix):
    imgs = [load(f"{prefix}-0{i}.png") for i in range(1, 7)]
    print(f"== {prefix} ==")
    for i, img in enumerate(imgs, 1):
        # 深色口鼻面罩区域（RGB 各通道均 < 90）质心 x
        rgb = img.convert("RGB")
        px = rgb.load()
        w, h = rgb.size
        sx = 0; cnt = 0
        for y in range(0, h, 2):
            for x in range(0, w, 2):
                r, g, b = px[x, y]
                if r < 90 and g < 90 and b < 90:
                    sx += x; cnt += 1
        cx = (sx / cnt) / w if cnt else -1
        print(f"  {prefix}-0{i}: dark-mask centroid x={cx:.3f} (0=left,1=right), dark px={cnt*4}")
    # 与帧1 的相似度 vs 帧1镜像相似度
    ref = imgs[0]
    ref_mirror = ref.transpose(Image.FLIP_LEFT_RIGHT)
    for i, img in enumerate(imgs[1:], 2):
        s_orig = similarity(ref, img)
        s_mirr = similarity(ref_mirror, img)
        print(f"  vs frame1: {prefix}-0{i} orig={s_orig:.1f} mirror={s_mirr:.1f} {'<- MIRROR-LIKE' if s_mirr < s_orig else ''}")

if __name__ == "__main__":
    from PIL import ImageChops
    analyze("sleep")
    analyze("walk")
