// 订阅流量提醒：多订阅一起查，每天 20:10 推送，也可立即查
// 参数 subs 一行一条「名字|链接」，只填链接也行；旧参数 subUrl 单条兼容
var arg = {};
if (typeof $argument !== "undefined" && $argument) {
  arg = (typeof $argument === "object") ? $argument : {subs: String($argument)};
}
function gb(bytes){ return (bytes / 1073741824).toFixed(2); }
var lines = [];
String(arg.subs || "").split(/[\n;；]+/).forEach(function(s){ s = s.trim(); if (s) lines.push(s); });
var old = String(arg.subUrl || "").trim();
if (old && lines.join("\n").indexOf(old) === -1) lines.unshift("机场订阅|" + old);
var items = [];
lines.forEach(function(s){
  var i = s.indexOf("|");
  if (i > 0 && s.slice(i + 1).trim().indexOf("http") === 0) items.push({name: s.slice(0, i).trim(), url: s.slice(i + 1).trim()});
  else if (s.indexOf("http") === 0) items.push({name: "订阅" + (items.length + 1), url: s});
});
if (!items.length) {
  $notification.post("📊 订阅流量", "还没填订阅链接", "在插件参数里一行一条填「名字|链接」，只填手机本地，不要发给任何人");
  $done({title: "📊 订阅流量", content: "还没填订阅链接\n在插件参数里一行一条填「名字|链接」"});
} else {
  var results = [], pending = items.length;
  items.forEach(function(it, idx){
    $httpClient.get({url: it.url, headers: {"User-Agent": "Loon/3.5.5"}}, function(error, response, data){
      var line;
      if (error || !response) {
        line = it.name + "：查询失败，网络没响应";
      } else {
        var headers = response.headers || {}, info = "";
        Object.keys(headers).forEach(function(k){ if (k.toLowerCase() === "subscription-userinfo") info = String(headers[k]); });
        if (!info) {
          line = it.name + "：没查到流量信息，链接可能不对或已失效";
        } else {
          var m = {};
          info.split(";").forEach(function(p){ var kv = p.split("="); if (kv.length === 2) m[kv[0].trim()] = parseFloat(kv[1].trim()) || 0; });
          var used = (m.upload || 0) + (m.download || 0), total = m.total || 0;
          var left = total > used ? total - used : 0;
          line = it.name + "：剩余 " + gb(left) + " GB，已用 " + gb(used) + " / 共 " + gb(total) + " GB";
          if (m.expire) { var d = new Date(m.expire * 1000); line += "，到期 " + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
        }
      }
      results[idx] = line;
      $notification.post("📊 " + it.name + "流量", line.split("：")[1] || line, "");
      if (--pending === 0) $done({title: "📊 订阅流量", content: results.join("\n")});
    });
  });
}
