# NOVA CITY
เกมสำรวจเมืองสามมิติบนมือถือ (Three.js + Vite) ภาพทั้งหมดสร้างด้วยโค้ด ไม่ใช้ไฟล์โมเดลหรือบริการภายนอก

## โครงสร้าง
- `index.html` หน้าเว็บและ HUD
- `src/main.js` ลูปเกม ผู้เล่น กล้อง ปุ่มควบคุม เมนู แสง และการบันทึก
- `src/world.js` เมือง ถนน ย่าน แม่น้ำ รถไฟฟ้า
- `src/people.js` ตัวละครและคนเดินเท้า
- `src/extras.js` ท้องฟ้า รถยนต์ รถไฟ ฝน แผนที่ย่อ
- `src/audio.js` เสียง
- `src/style.css`, `public/favicon.svg`

## รันบนคอมพิวเตอร์ (ถ้ามี)
ต้องมี Node.js 18 หรือ 20 ขึ้นไป: `npm install`, `npm run dev`, `npm run build`, `npm run preview`

## อัปโหลดจากมือถือ
1. แตก ZIP ด้วยแอป Files by Google
2. ใน github.com สร้าง repository ใหม่ (ติ๊ก Add a README) แล้วเปิดด้วย Chrome แบบ "เว็บไซต์เดสก์ท็อป"
3. Add file > Upload files เลือก `index.html`, `package.json`, `vite.config.js`, `README.md` แล้ว Commit
4. สร้างไฟล์ในโฟลเดอร์: Add file > Create new file พิมพ์ชื่อ เช่น `src/main.js` แล้ววางเนื้อหา ทำกับ `src/world.js`, `src/people.js`, `src/style.css`, `public/favicon.svg`
5. ไฟล์ `.gitignore` ไม่จำเป็นสำหรับการอัปโหลดผ่านเว็บ

## Vercel
Add New > Project > Import repository แล้วตั้ง Framework: **Vite**, Root: `./`, Build: `npm run build`, Output: `dist` แล้วกด Deploy (ไม่ต้องมี environment variables)

## อัปเดตเกม
แก้ไฟล์ใน GitHub แล้ว Commit จากนั้น Vercel จะ deploy ใหม่เอง

## แก้ปัญหา
- Deploy ล้มเหลว: เปิด Build Logs ตรวจว่า `package.json` อยู่ชั้นบนสุด และชื่อโฟลเดอร์ `src` ถูกต้อง
- จอว่าง: ดูข้อความบนหน้าจอ อัปเดต Chrome และรีเฟรช

## ข้อจำกัด
เสียงสังเคราะห์ด้วย Web Audio, ไม่มี package-lock.json (สร้างได้ด้วย `npm install`), การสะท้อนใช้ environment map (ไม่สะท้อนตึกจริง), ไม่มีเงาสะท้อนแบบ planar
