/* تسجيل الأسماء + قراءة السجل.
   كل حجز بيتحفظ كصفحة واحدة في حساب خاص على خدمة Telegraph (مجانية، من غير تسجيل).
   السجل بيقرا كل الصفحات مرة واحدة. */
(function(){
  var API = "https://api.telegra.ph/";
  var PREFIX = "AMB|";

  function cfg(){ return window.AMBABY || {}; }
  function ready(){ return !!(cfg().TG_TOKEN && cfg().TG_TOKEN.indexOf("PUT_") !== 0); }
  function clean(s){ return String(s == null ? "" : s).replace(/\|/g, " ").replace(/\s+/g, " ").trim(); }

  function save(row){
    if(!ready()) return Promise.resolve({ok:false, reason:"not-configured"});
    var title = PREFIX + clean(row.name) + "|" + (row.handout ? "LH" : "L") + "|" + row.total + "|" + row.at;
    var body = new URLSearchParams();
    body.set("access_token", cfg().TG_TOKEN);
    body.set("title", title.slice(0, 250));
    body.set("author_name", cfg().TG_AUTHOR || "Ambaby math");
    body.set("content", JSON.stringify([{tag:"p", children:[JSON.stringify(row)]}]));
    body.set("return_content", "false");
    return fetch(API + "createPage", {method:"POST", body: body})
      .then(function(r){ return r.json(); })
      .then(function(j){ return {ok: !!j.ok, error: j.error}; })
      .catch(function(){ return {ok:false, reason:"network"}; });
  }

  function parse(page){
    var t = String(page.title || "");
    if(t.indexOf(PREFIX) !== 0) return null;
    var parts = t.split("|");
    if(parts.length < 5) return null;
    var kind = parts[2];
    var name = parts[1].trim();
    if(!name) return null;
    return {
      name: name,
      lesson: kind.indexOf("L") >= 0,
      handout: kind === "LH",
      total: parseInt(parts[3], 10) || 0,
      at: parts.slice(4).join("|").trim(),
      path: page.path
    };
  }

  function list(){
    if(!ready()) return Promise.resolve({ok:false, reason:"not-configured"});
    var url = API + "getPageList?access_token=" + encodeURIComponent(cfg().TG_TOKEN) + "&limit=200&offset=0";
    return fetch(url)
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j.ok) return {ok:false, error: j.error};
        var rows = (j.result.pages || []).map(parse).filter(Boolean);
        rows.sort(function(a, b){ return String(b.at).localeCompare(String(a.at)); });
        return {ok:true, rows: rows};
      })
      .catch(function(){ return {ok:false, reason:"network"}; });
  }

  window.REG = {ready: ready, save: save, list: list};
})();
