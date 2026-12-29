# NAMEFORGE
เว็บ static ไม่ต้อง build
1. แตก ZIP แล้วอัปโหลดไฟล์ทั้งหมดไปที่ root ของ GitHub repo
2. Vercel > Add New Project > เลือก repo > Framework: Other > Deploy
3. เปลี่ยนโดเมนใน canonical/sitemap: ค้นหา https://nameforgeone.vercel.app แล้วแทนด้วยโดเมนจริง
   (หรือเปลี่ยนชื่อ build.py.txt และ en.py.txt เป็น .py แล้วรัน `SITE=https://โดเมน python3 build.py` จะได้ HTML ใหม่ใน site/)
- โฆษณา: ใส่โค้ด AdSense ในฟังก์ชัน ad() ของ build.py หรือใน <aside class="ad">
