package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	_ "github.com/lib/pq"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

var db *sql.DB

type Entry struct{ Kind, Key, Value string }

func valid(e Entry) bool {
	switch e.Kind {
	case "apply":
		return strings.Contains("012345", e.Key) && len(e.Key) == 1 && strings.TrimSpace(e.Value) != ""
	case "pass":
		v := strings.Join(strings.Fields(strings.TrimSuffix(strings.TrimSpace(e.Value), ";")), " ")
		return e.Key == "SQL" && strings.EqualFold(v, "group by region") || e.Key == "Growth" && v == "25"
	case "note":
		return e.Key == "SQL" || e.Key == "Growth"
	}
	return false
}
func handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	c, err := r.Cookie("jsid")
	if err != nil || len(c.Value) != 32 {
		if r.Method != "GET" {
			w.WriteHeader(401)
			return
		}
		c = &http.Cookie{Name: "jsid", Value: rand.Text()[:16] + rand.Text()[:16], HttpOnly: true, SameSite: http.SameSiteStrictMode, Path: "/", MaxAge: 2592000}
		http.SetCookie(w, c)
		err = nil
	}
	ctx := r.Context()
	switch r.Method {
	case "POST":
		var e Entry
		if r.Header.Get("Content-Type") != "application/json" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 16000)).Decode(&e) != nil || !valid(e) {
			w.WriteHeader(422)
			return
		}
		_, err = db.ExecContext(ctx, `insert into progress values($1,$2,$3,$4) on conflict (owner,kind,item) do update set detail=excluded.detail where progress.kind='note'`, c.Value, e.Kind, e.Key, e.Value)
	case "DELETE":
		if r.Header.Get("Content-Type") != "application/json" {
			w.WriteHeader(403)
			return
		}
		_, err = db.ExecContext(ctx, "delete from progress where owner=$1", c.Value)
	case "GET":
	default:
		w.WriteHeader(405)
		return
	}
	if err != nil {
		w.WriteHeader(500)
		return
	}
	rows, err := db.QueryContext(ctx, "select kind,item,detail from progress where owner=$1", c.Value)
	if err != nil {
		w.WriteHeader(500)
		return
	}
	defer rows.Close()
	out := map[string]map[string]string{"apply": {}, "pass": {}, "note": {}}
	for rows.Next() {
		var e Entry
		if rows.Scan(&e.Kind, &e.Key, &e.Value) != nil {
			w.WriteHeader(500)
			return
		}
		out[e.Kind][e.Key] = e.Value
	}
	if rows.Err() != nil {
		w.WriteHeader(500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(out)
}
func main() {
	var err error
	db, err = sql.Open("postgres", os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal(err)
	}
	_, err = db.Exec("create table if not exists progress(owner text, kind text, item text, detail text not null, primary key(owner,kind,item))")
	if err != nil {
		log.Fatal(err)
	}
	http.HandleFunc("/api/progress", handler)
	server := http.Server{Addr: "127.0.0.1:18086", ReadHeaderTimeout: 5 * time.Second}
	log.Fatal(server.ListenAndServe())
}
