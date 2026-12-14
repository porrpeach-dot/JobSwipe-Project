"use client";
import { useEffect, useState, useRef } from "react";
import { jobs, lessons } from "./data";
type Progress = Record<"apply" | "pass" | "note", Record<string, string>>;
export default function Home() {
  const [p, set] = useState<Progress>({ apply: {}, pass: {}, note: {} });
  const [page, tab] = useState(0),
    [filter, choose] = useState("ทั้งหมด"),
    [index, pick] = useState(0),
    [skill, select] = useState("SQL"),
    [mode, show] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const [co, title, location, pay, key, , , desc] = jobs[index],
    [topic, lesson, question, example, hint] = lessons[skill];
  const count = Object.keys(p.apply).length;
  const pool = jobs.filter((_, i) => !count || p.apply[i]);
  const frequency = (s: string) => pool.filter((j) => j[4] === s).length;
  const skills = Object.keys(lessons).sort(
    (a, b) => frequency(b) - frequency(a),
  );
  const next = skills.find((s) => frequency(s) && !p.pass[s]);
  const tabs = ["ค้นหางาน", "ใบสมัคร (" + count + ")", "เรียนรู้", "พอร์ตของฉัน"];
  async function sync(kind = "load", key = "", value = "") {
    wait(true);
    warn("");
    try {
      const r = await fetch("/api/progress", {
        method: kind === "load" ? "GET" : kind === "reset" ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body:
          kind === "load" || kind === "reset"
            ? undefined
            : JSON.stringify({ kind, key, value }),
        cache: "no-store",
      });
      if (!r.ok) {
        warn(
          r.status === 422 && kind === "pass"
            ? "ลองอีกครั้ง · " + hint
            : "บันทึกไม่ได้ กรุณาลองอีกครั้ง",
        );
        return false;
      }
      set(await r.json());
      return true;
    } catch {
      warn("เชื่อมต่อไม่ได้ โปรดลองอีกครั้ง");
      return false;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void sync();
  }, []);
  function open(m: string, s = skill, i = index) {
    warn("");
    pick(i);
    select(s);
    show(m);
    dialog.current?.showModal();
  }
  function go(n: number) {
    dialog.current?.close();
    tab(n);
    choose("ทั้งหมด");
    window.scrollTo(0, 0);
  }
  const train = (s: string) => open(p.pass[s] ? "work" : "learn", s);
  const alert = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );
  return (
    <>
      <header>
        <strong>
          <i>J</i>JobSwipe
        </strong>
        <nav>
          {tabs.map((t, i) => (
            <button
              key={i}
              className={page === i ? "active" : ""}
              onClick={() => go(i)}
            >
              {t}
            </button>
          ))}
        </nav>
        <span className="badge">พิม · Demo</span>
      </header>
      <main>
        {!mode && alert}
        {(page === 0 || page === 2) && (
          <div className="hero">
            <img src="/art.svg" alt="" />
            <div className="copy">
              <span className="lime">✦　CAREER AGENT</span>
              <h1>
                {next ? "พิม ลองฝึก " + next + " วันนี้ไหม?" : "พร้อมโชว์ผลงานแล้ว"}
              </h1>
              <p>
                {next
                  ? frequency(next) +
                    " จาก " +
                    pool.length +
                    " งานที่" +
                    (count ? "สมัคร" : "แนะนำ") +
                    " ต้องใช้ " +
                    next +
                    " · " +
                    lessons[next][0]
                  : "คุณผ่านแบบฝึกสำหรับงานกลุ่มนี้แล้ว"}
              </p>
              <button
                disabled={busy}
                onClick={() => (next ? train(next) : go(3))}
              >
                {next ? "เริ่มฝึก 5 นาที →" : "ดูพอร์ต →"}
              </button>
            </div>
          </div>
        )}
        <div className="row section">
          <h2>{page ? tabs[page] : "งานแนะนำสำหรับคุณ"}</h2>
          {page === 0 && (
            <select
              aria-label="รูปแบบงาน"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              {["ทั้งหมด", "Remote", "Hybrid", "On-site"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
        </div>
        <div className="grid">
          {page < 2
            ? jobs.map(([company, role, loc, salary, s, logo, color], i) => {
                const applied = p.apply[i];
                if (
                  (page === 1 && !applied) ||
                  (filter !== "ทั้งหมด" && filter !== loc)
                )
                  return null;
                return (
                  <article key={i}>
                    <div className="row">
                      <span className="logo" style={{ background: color }}>
                        {logo}
                      </span>
                      <span className="badge">
                        {applied
                          ? "✓ สมัครแล้ว"
                          : p.pass[s]
                            ? "ฝึกครบแล้ว"
                            : "ตรง 2/3 ทักษะ"}
                      </span>
                    </div>
                    <div>
                      <small>{company}</small>
                      <h3>{role}</h3>
                    </div>
                    <div>
                      กรุงเทพฯ · {loc}
                      <br />
                      <b>฿{salary}</b> / เดือน
                    </div>
                    <div className="tags">
                      <span>✓ Excel</span>
                      <span>✓ Dashboard</span>
                      <span className={p.pass[s] ? "" : "gap"}>
                        {p.pass[s] ? "✓ " : "＋ "}
                        {s}
                      </span>
                    </div>
                    <div className="actions">
                      <button onClick={() => open("detail", s, i)}>
                        รายละเอียด
                      </button>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() =>
                          applied ? train(s) : open("apply", s, i)
                        }
                      >
                        {applied
                          ? p.pass[s]
                            ? "ดูผลงาน"
                            : "ฝึก " + s
                          : "สมัครเลย ↗"}
                      </button>
                    </div>
                  </article>
                );
              })
            : skills
                .filter((s) => page === 2 || p.pass[s])
                .map((s) => (
                  <article key={s}>
                    <small>{p.pass[s] ? "✓ ผ่านแบบฝึก" : "บทเรียน · 5 นาที"}</small>
                    <h3>{lessons[s][0]}</h3>
                    <p>
                      {frequency(s)} งานที่{count ? "สมัคร" : "แนะนำ"}ใช้ {s}
                    </p>
                    <button className="primary" onClick={() => train(s)}>
                      {p.pass[s] ? "เปิดผลงาน" : "เริ่มฝึก"}
                    </button>
                    {p.pass[s] && (
                      <button onClick={() => open("cert", s)}>
                        ใบรับรองตัวอย่าง
                      </button>
                    )}
                  </article>
                ))}
        </div>
        {page === 1 && !count && (
          <button onClick={() => go(0)}>เลือกงานแรกที่อยากสมัคร →</button>
        )}
        {page === 3 && !Object.keys(p.pass).length && (
          <button onClick={() => go(2)}>ผ่านแบบฝึกเพื่อสร้างผลงาน →</button>
        )}
      </main>
      <footer>
        ข้อมูลจำลอง · ไม่มีการส่งถึงนายจ้าง{" "}
        <button
          className="link"
          disabled={busy}
          onClick={async () => {
            if (confirm("ลบข้อมูลฝึกและใบสมัครของเดโมนี้?") && (await sync("reset")))
              go(0);
          }}
        >
          เริ่มใหม่ ↺
        </button>
      </footer>
      <dialog
        ref={dialog}
        onClose={() => {
          show("");
          warn("");
        }}
      >
        <div className="row">
          <h2>
            {
              {
                detail: title,
                apply: "ตรวจใบสมัคร",
                done: "สมัครแบบจำลองแล้ว ✓",
                learn: topic,
                work: "ผลงานของฉัน",
                cert: "ใบรับรอง",
              }[mode]
            }
          </h2>
          <button onClick={() => dialog.current?.close()} aria-label="ปิด">
            ×
          </button>
        </div>
        {mode === "detail" && (
          <>
            <p>
              {co} · {location} · ฿{pay}
            </p>
            {desc}
            <div className="note">ทักษะที่ใช้ · Excel, Dashboard, {key}</div>
            {p.apply[index] ? (
              <p>ข้อความที่ส่งจำลอง · {p.apply[index]}</p>
            ) : (
              <button className="primary" onClick={() => open("apply")}>
                สมัครเลย
              </button>
            )}{" "}
            <button onClick={() => train(key)}>ฝึก {key}</button>
          </>
        )}
        {mode === "done" && (
          <>
            <p>
              ระหว่างรอผลจาก {co} ลองฝึก {key} ตามที่ประกาศระบุ
            </p>
            <button className="primary" onClick={() => train(key)}>
              {p.pass[key] ? "ดูผลงาน" : "เริ่มฝึก"}
            </button>{" "}
            <button onClick={() => go(1)}>ดูใบสมัคร</button>
          </>
        )}
        {["apply", "learn", "work"].includes(mode) && (
          <form
            key={mode}
            onSubmit={async (e) => {
              e.preventDefault();
              const value = String(new FormData(e.currentTarget).get("value"));
              if (
                await sync(
                  mode === "apply"
                    ? "apply"
                    : mode === "learn"
                      ? "pass"
                      : "note",
                  mode === "apply" ? String(index) : skill,
                  value,
                )
              ) {
                if (!dialog.current?.open) return;
                if (mode === "work") go(3);
                else show(mode === "apply" ? "done" : "work");
              }
            }}
          >
            {mode === "apply" ? (
              <>
                <h3>
                  {title} · {co}
                </h3>
                <p>พิม · Pim_Resume.pdf (ตัวอย่าง)</p>
                <label>
                  ข้อความแนะนำตัว
                  <textarea
                    name="value"
                    maxLength={1000}
                    required
                    defaultValue={
                      "สนใจตำแหน่ง " +
                      title +
                      " ที่ " +
                      co +
                      " ค่ะ มีประสบการณ์ใช้ Excel และสร้าง Dashboard อยากช่วยทีม" +
                      desc
                    }
                  />
                </label>
                <p>ใช้ข้อมูลสมมติเท่านั้น ระบบจะบันทึกข้อความลงฐานข้อมูลเดโม</p>
              </>
            ) : mode === "learn" ? (
              <>
                <div className="note">{lesson}</div>
                <b>{question}</b>
                <pre>{example}</pre>
                <input
                  name="value"
                  aria-label="คำตอบ"
                  required
                  maxLength={100}
                />
              </>
            ) : (
              <>
                <h3>{topic}</h3>
                <p>{question}</p>
                <div className="note">
                  {skill === "SQL" ? example + " " : ""}
                  {p.pass[skill]}
                  {skill === "Growth" ? "%" : ""}
                </div>
                <label>
                  อธิบายวิธีคิด
                  <textarea
                    name="value"
                    maxLength={1000}
                    defaultValue={p.note[skill]}
                  />
                </label>
              </>
            )}
            <button className="primary" disabled={busy}>
              {mode === "apply"
                ? "ยืนยันสมัครแบบจำลอง"
                : mode === "learn"
                  ? "ตรวจคำตอบ"
                  : "บันทึกในพอร์ต"}
            </button>
          </form>
        )}
        {mode === "cert" && (
          <>
            <div className="paper">
              <b>✦ JobSwipe AI</b>
              <p>CERTIFICATE OF COMPLETION</p>
              <h1>พิม</h1>ผ่านแบบฝึกหัดเบื้องต้น<h3>{topic}</h3>
              <small>DEMO · เอกสารตัวอย่างเท่านั้น</small>
            </div>
            <button onClick={() => window.print()}>พิมพ์ / บันทึก PDF</button>
          </>
        )}
        {alert}
      </dialog>
    </>
  );
}
