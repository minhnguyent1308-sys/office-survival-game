#!/usr/bin/env sh
# Gom các file cần để chơi vào dist/ (game đọc JSON cùng thư mục với trang, và trang chính tên index.html).
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp visual-design/tang-intern.html dist/index.html
cp visual-design/tang-junior.html visual-design/phong-tro.html visual-design/tra-sua.html visual-design/so-lieu.html \
   visual-design/engine.js visual-design/world.js visual-design/minigames.js visual-design/placements.js visual-design/mo-dau.js visual-design/ho-so.js visual-design/bieu-tuong.js visual-design/the-ket-cuc.js visual-design/canh-ket-cuc.js visual-design/noi-that.js visual-design/so.css visual-design/gop-y.js visual-design/dien-thoai.css visual-design/the-nhan-vien.js visual-design/the-nhan-vien.css visual-design/phong-to.js visual-design/kpi-the.js visual-design/tat-nien.js \
   visual-design/van-phong.js visual-design/van-phong.css visual-design/ban-do-intern.js visual-design/ban-do-junior.js dist/
mkdir -p dist/hud && cp visual-design/hud/*.png dist/hud/
cp kich-ban/cards.json kich-ban/su-kien.json kich-ban/su-kien-la.json kich-ban/handbook.json kich-ban/minigames.json kich-ban/danh-gia.json kich-ban/nhip-choi.json kich-ban/placements.json kich-ban/mo-dau.json kich-ban/than-thiet.json kich-ban/do-luong.json kich-ban/noi-that.json \
   kich-ban/cards-junior.json kich-ban/handbook-junior.json kich-ban/danh-gia-junior.json kich-ban/nhip-choi-junior.json kich-ban/cau-thoai-junior.json dist/
echo "Xong: mở dist/ bằng một web server tĩnh (xem README)."
