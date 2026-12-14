from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    a = b.new_page()
    a.set_default_timeout(4500)
    url='http://127.0.0.1:3017'
    a.goto(url,wait_until='networkidle')
    def click(s):
        a.get_by_text(s,exact=True).first.click()
    click('สมัครเลย ↗')
    click('ยืนยันสมัครแบบจำลอง')
    click('เริ่มฝึก')
    a.fill('input','wrong')
    click('ตรวจคำตอบ')
    a.get_by_role('alert').wait_for()
    a.fill('input','group by region')
    click('ตรวจคำตอบ')
    a.fill('textarea','ทดสอบ')
    click('บันทึกในพอร์ต')
    click('ใบรับรองตัวอย่าง')
    a.reload(wait_until='networkidle')
    click('ใบสมัคร (1)')
    click('ดูผลงาน')
    assert a.input_value('textarea')=='ทดสอบ'
    other=b.new_page(viewport={'width':375,'height':800})
    other.goto(url,wait_until='networkidle')
    assert other.get_by_text('ใบสมัคร (0)').is_visible()
    assert other.evaluate('document.body.scrollWidth')==375
    print('OK')
