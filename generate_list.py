import os
import json

IMAGE_FOLDER = 'static/more_imgs'
OUTPUT_FILE = 'static/image_list.json' # 让JS可以方便地访问到

def create_image_list():
    """扫描文件夹并创建一个JSON文件"""
    try:
        all_files = os.listdir(IMAGE_FOLDER)
        image_files = [f for f in all_files if f.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp'))]
        
        with open(OUTPUT_FILE, 'w') as f:
            json.dump(image_files, f)
            
        print(f"成功生成图片列表: {OUTPUT_FILE}，包含 {len(image_files)} 张图片。")
        
    except FileNotFoundError:
        print(f"错误: 文件夹 '{IMAGE_FOLDER}' 不存在。")

if __name__ == '__main__':
    create_image_list()
