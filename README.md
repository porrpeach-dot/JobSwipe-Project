# JobSwipe — Apply & Grow

เดโมในเครื่อง ใช้ข้อมูลจำลอง ไม่มีการส่งใบสมัครจริง ระบบจัดลำดับบทเรียนตามความถี่ของทักษะในงานที่สมัคร หากยังไม่ได้สมัครจะใช้ทุกงาน ไม่มีการเรียก LLM

## วิธีรัน

ใช้ Go 1.25.5+, Node 24, Docker เปิดเทอร์มินัลจากโฟลเดอร์ JobSwipe-Project

```sh
docker run --name jobswipe-db -d -e POSTGRES_PASSWORD=localtest -p 127.0.0.1:55432:5432 -v jobswipe-data:/var/lib/postgresql/data postgres:16-alpine
docker exec jobswipe-db pg_isready -U postgres
```

เมื่อฐานข้อมูลพร้อม ให้เปิด API ในหน้าต่างแรก (ครั้งถัดไปใช้ docker start jobswipe-db)

```sh
cd api
DATABASE_URL='postgres://postgres:localtest@127.0.0.1:55432/postgres?sslmode=disable' go run .
```

เปิดเว็บในหน้าต่างที่สอง

```sh
cd web
npm ci
npm run build
npm start -- -H 127.0.0.1 -p 3017
```

เข้า http://127.0.0.1:3017 แล้วสมัครตำแหน่ง Data Analyst และลองตอบ GROUP BY region ในบท SQL หรือสมัคร Marketing Analyst แล้วตอบ 25 ในบท Growth

## ตรวจสอบ

รัน python smoke.py จากโฟลเดอร์ JobSwipe-Project ขณะทั้งสองบริการทำงาน ต้องติดตั้ง Python Playwright และ Chromium ที่ /usr/bin/chromium

เว็บส่ง GET, POST และ DELETE ไป /api/progress ผ่าน Next.js ไป Go พอร์ต 18086 ฐานข้อมูลสร้างตาราง progress อัตโนมัติ แยกเบราว์เซอร์ด้วยคุกกี้อายุ 30 วัน ปุ่มเริ่มใหม่ล้างข้อมูลของเซสชันนั้น ข้อมูลในฐานข้อมูลไม่ถูกลบอัตโนมัติเมื่อคุกกี้หมดอายุ

ใช้เฉพาะบนเครื่องทดสอบ ยังไม่มีบัญชีผู้ใช้จริง การตรวจแบบฝึกเป็นการเทียบคำตอบตัวอย่าง ใบรับรองใช้สาธิตเท่านั้น

## การพัฒนาผ่าน Git

ดู [แผนผลิตภัณฑ์](docs/JobSwipe.md) สำหรับขอบเขตระยะถัดไป เก็บเว็บใน `web/` และ API ใน `api/` ของรีโปเดียวกัน

เริ่มงานใหม่จาก main ที่อัปเดตแล้ว แยก branch ตามงาน ตรวจ diff และรัน smoke.py ก่อนเปิด Pull Request เข้า main

```sh
git switch main
git pull --ff-only origin main
git switch -c feat/next-task
```
