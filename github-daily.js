// 每日 GitHub 高星软件推荐：PC/iOS，每天一款不重复
var queries = [
  "topic:windows stars:>5000 pushed:>2026-01-01",
  "topic:ios stars:>5000 pushed:>2026-01-01",
  "topic:desktop-app stars:>5000 pushed:>2026-01-01"
];
var now = new Date();
var seed = now.getFullYear() * 372 + (now.getMonth()+1) * 31 + now.getDate();
var q = queries[seed % queries.length];
var url = "https://api.github.com/search/repositories?sort=stars&order=desc&per_page=50&q=" + encodeURIComponent(q);
$httpClient.get({url:url,headers:{"Accept":"application/vnd.github+json","User-Agent":"loon-github-daily"}}, function(error, response, data){
  try {
    var items = JSON.parse(data).items || [];
    if (!items.length) { $done(); return; }
    var seen = [];
    try { seen = JSON.parse($persistentStore.read("github_daily_seen") || "[]"); } catch(e) {}
    var fresh = items.filter(function(r){ return seen.indexOf(r.id) === -1; });
    if (!fresh.length) { seen = []; fresh = items; }
    var pick = fresh[seed % fresh.length];
    seen.push(pick.id);
    $persistentStore.write(JSON.stringify(seen), "github_daily_seen");
    var stars = pick.stargazers_count >= 1000 ? (pick.stargazers_count/1000).toFixed(1).replace(/\.0$/,"") + "k" : pick.stargazers_count;
    var desc = (pick.description || "").slice(0, 60);
    $notification.post("⭐ 今日 GitHub 高星软件", pick.full_name + "  ★" + stars, desc + "（点开看）", {openUrl: pick.html_url});
  } catch(e) {}
  $done();
});
