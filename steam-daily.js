// 每日游戏推荐：Steam 国区当月热销榜前100里挑正在打折的，每天一款不重复
$httpClient.get("https://store.steampowered.com/search/results/?query&start=0&count=100&sort_by=_ASC&json=1&cc=CN&l=schinese&category1=998", function(error, response, data){
  try {
    var items = JSON.parse(data).items || [];
    var list = items.map(function(i){
      var m = /apps\/(\d+)\//.exec(i.logo || "");
      return m ? {id:Number(m[1]), name:i.name} : null;
    }).filter(Boolean);
    if (!list.length) { $done(); return; }
    var seen = [];
    try { seen = JSON.parse($persistentStore.read("steam_daily_seen") || "[]"); } catch(e) {}
    var fresh = list.filter(function(g){ return seen.indexOf(g.id) === -1; });
    if (!fresh.length) { seen = []; fresh = list; }
    var now = new Date();
    var seed = now.getFullYear() * 372 + (now.getMonth()+1) * 31 + now.getDate();
    var idx = seed % fresh.length, tries = 0;
    function tryPick(){
      if (tries >= Math.min(fresh.length, 20)) { $done(); return; }
      var pick = fresh[(idx + tries) % fresh.length];
      tries++;
      $httpClient.get("https://store.steampowered.com/api/appdetails?appids=" + pick.id + "&cc=CN&l=schinese&filters=price_overview", function(e2, r2, d2){
        var po = null;
        try { po = JSON.parse(d2)[pick.id].data.price_overview; } catch(e) {}
        if (po && po.discount_percent > 0) {
          seen.push(pick.id);
          $persistentStore.write(JSON.stringify(seen), "steam_daily_seen");
          var price = "¥" + (po.final/100).toFixed(2).replace(/\.00$/,"") + "  -" + po.discount_percent + "%";
          $notification.post("🎮 今日打折好评游戏", pick.name, price + "（点开看）", {openUrl: "https://store.steampowered.com/app/" + pick.id + "/?cc=CN&l=schinese"});
          $done();
        } else tryPick();
      });
    }
    tryPick();
  } catch(e) { $done(); }
});
