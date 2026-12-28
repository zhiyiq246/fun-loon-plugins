// AI 免费新模型提醒：OpenRouter 免费模型上新才推
$httpClient.get({url:"https://openrouter.ai/api/v1/models",headers:{"User-Agent":"loon-ai-free"}}, function(error, response, data){
  try {
    var items = (JSON.parse(data).data || []).filter(function(m){
      return m.pricing && String(m.pricing.prompt)==="0" && String(m.pricing.completion)==="0";
    });
    if (!items.length) { $done(); return; }
    var ids = items.map(function(m){ return m.id; });
    var seenRaw = $persistentStore.read("ai_free_seen");
    if (!seenRaw) {
      $persistentStore.write(JSON.stringify(ids), "ai_free_seen");
      $notification.post("🤖 AI免费模型已盯上", "当前免费模型 " + items.length + " 个", "以后有新的免费模型上架就推你", {openUrl:"https://openrouter.ai/models?max_price=0"});
      $done(); return;
    }
    var seen = [];
    try { seen = JSON.parse(seenRaw); } catch(e) {}
    var fresh = items.filter(function(m){ return seen.indexOf(m.id) === -1; });
    $persistentStore.write(JSON.stringify(ids), "ai_free_seen");
    fresh.slice(0,3).forEach(function(m){
      $notification.post("🤖 新免费AI模型", m.name || m.id, "OpenRouter 免费可用，点开看", {openUrl:"https://openrouter.ai/models?max_price=0"});
    });
  } catch(e) {}
  $done();
});
