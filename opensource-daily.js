// 每日开源折腾项目：自部署/AI/自动化，每天一款不重复
var queries = [
  "topic:ai-agent stars:>1000 pushed:>2026-01-01",
  "topic:llm stars:>1000 pushed:>2026-01-01",
  "topic:stable-diffusion stars:>1000 pushed:>2026-01-01",
  "topic:self-hosted stars:>1000 pushed:>2026-01-01",
  "topic:automation stars:>1000 pushed:>2026-01-01",
  "topic:docker stars:>1000 pushed:>2026-01-01"
];
var labels = ["AI智能体","大模型","生图生视频","自建服务","自动化","Docker折腾"];
var now = new Date();
var seed = now.getFullYear() * 372 + (now.getMonth()+1) * 31 + now.getDate();
var qi = seed % queries.length;
var url = "https://api.github.com/search/repositories?sort=stars&order=desc&per_page=50&q=" + encodeURIComponent(queries[qi]);
$httpClient.get({url:url,headers:{"Accept":"application/vnd.github+json","User-Agent":"loon-opensource-daily"}}, function(error, response, data){
  try {
    var items = JSON.parse(data).items || [];
    if (!items.length) { $done(); return; }
    var seen = [];
    try { seen = JSON.parse($persistentStore.read("opensource_daily_seen") || "[]"); } catch(e) {}
    var fresh = items.filter(function(r){ return seen.indexOf(r.id) === -1; });
    if (!fresh.length) { seen = []; fresh = items; }
    var pick = fresh[seed % fresh.length];
    seen.push(pick.id);
    $persistentStore.write(JSON.stringify(seen), "opensource_daily_seen");
    var stars = pick.stargazers_count >= 1000 ? (pick.stargazers_count/1000).toFixed(1).replace(/\.0$/,"") + "k" : pick.stargazers_count;
    var desc = (pick.description || "").slice(0, 70);
    $notification.post("🔧 今日开源折腾项目", pick.full_name + "  ★" + stars + " · " + labels[qi], desc, {openUrl: pick.html_url});
  } catch(e) {}
  $done();
});
